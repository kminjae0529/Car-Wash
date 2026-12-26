// 맥 상단바의 빈 공간에 "나만의 자동차"를 보여 주는 앱.
// 차를 누르면 바로 아래에 꾸미기 화면이 열리고, 그 안에서 차량 선택과 튜닝을 한다.
// 꾸미기 화면은 다른 앱 위에 계속 떠 있는 창으로 띄워 둘 수도 있다.
import AppKit
import Network
import ServiceManagement
import WebKit

private let defaultSite = "http://localhost:3000"
private let syncPort: NWEndpoint.Port = 17321
private let maxRequestBytes = 1_000_000

private enum Saved {
    static let site = "siteAddress"
    static let title = "lastTitle"
    static let status = "lastStatus"
    static let picture = "lastPicture"
    static let tunedCar = "lastTunedCar"
    static let nextWash = "nextWashDate"
    static let dirt = "dirtScore"
    static let hidesWash = "hidesWashInfo"
    static let askedLogin = "loginItemWasSet"
    static let floats = "floatsOnScreen"
    static let hasShown = "studioWasShown"
}

/// 웹의 `CarBarUpdateSchema`(src/types/wash.ts)와 같은 형식
private struct CarUpdate: Decodable {
    var modelNameKo: String
    var statusText: String?
    var snapshotDataUrl: String?
    /// 나만의 자동차 저장 데이터(JSON)
    var tunedCarState: String?
    var dirtScore: Int?
    /// 오래된 값과 구분하도록, 보내지 않으면 바깥이 nil이고 기록이 없으면 안쪽이 nil이다
    var nextWashDate: String??

    private enum Key: String, CodingKey {
        case modelNameKo, statusText, snapshotDataUrl, tunedCarState, dirtScore, nextWashDate
    }

    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: Key.self)
        modelNameKo = try values.decode(String.self, forKey: .modelNameKo)
        statusText = try values.decodeIfPresent(String.self, forKey: .statusText)
        snapshotDataUrl = try values.decodeIfPresent(String.self, forKey: .snapshotDataUrl)
        tunedCarState = try values.decodeIfPresent(String.self, forKey: .tunedCarState)
        dirtScore = try values.decodeIfPresent(Int.self, forKey: .dirtScore)
        nextWashDate = values.contains(.nextWashDate)
            ? .some(try values.decodeIfPresent(String.self, forKey: .nextWashDate))
            : nil
    }
}

/// 상단바와 웹 중 어느 쪽 차가 최신인지 가리는 데 필요한 부분만 읽는다
private struct TunedCarHead: Decodable {
    var updatedAt: Double?
    var widgetSubject: String?

    init?(_ json: String?) {
        guard let json, let head = try? JSONDecoder().decode(Self.self, from: Data(json.utf8)) else { return nil }
        self = head
    }
}

private struct CarAnswer: Encodable {
    var tunedCarState: String?

    private enum Key: String, CodingKey { case tunedCarState }

    func encode(to encoder: Encoder) throws {
        var values = encoder.container(keyedBy: Key.self)
        try values.encode(tunedCarState, forKey: .tunedCarState)
    }
}

private enum Receipt {
    case accepted, stale, unreadable
}

final class AppDelegate: NSObject, NSApplicationDelegate, NSWindowDelegate, WKScriptMessageHandler,
    WKNavigationDelegate, WKUIDelegate {
    private let statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    private let popover = NSPopover()
    private var webView: WKWebView!
    /// 다른 앱을 쓰는 동안에도 맨 위에 보이는 창
    private lazy var panel = makePanel()
    private var listener: NWListener?
    private var isPageReady = false
    private let defaults = UserDefaults.standard

    private var site: URL {
        let saved = defaults.string(forKey: Saved.site) ?? defaultSite
        return URL(string: saved) ?? URL(string: defaultSite)!
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        setUpEditMenu()
        setUpWebView()
        setUpStatusItem()
        startSyncServer()
        loadStudio()
        startAtLoginOnFirstRun()
        if defaults.bool(forKey: Saved.floats) {
            showPanel()
        } else if !defaults.bool(forKey: Saved.hasShown) {
            // 처음 켠 사람이 어디를 눌러야 하는지 알 수 있게 한 번 열어 준다
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in self?.showPopover() }
        }
        defaults.set(true, forKey: Saved.hasShown)
        // 날짜가 바뀌거나 잠자기에서 깨면 남은 날을 다시 센다
        NotificationCenter.default.addObserver(
            self, selector: #selector(refreshLater), name: .NSCalendarDayChanged, object: nil)
        NSWorkspace.shared.notificationCenter.addObserver(
            self, selector: #selector(refreshLater), name: NSWorkspace.didWakeNotification, object: nil)
    }

    /// 앱을 다시 열면 창으로 보여 준다. 상단바가 꽉 차거나 노치에 가려 차가 안 보일 때도 쓸 수 있다
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        setFloating(true)
        return false
    }

    // MARK: 상단바

    private func setUpStatusItem() {
        // ⌘ 키를 누른 채 끌어 옮긴 자리를 기억한다
        statusItem.autosaveName = "CarBar"
        guard let button = statusItem.button else { return }
        button.target = self
        button.action = #selector(handleClick)
        button.sendAction(on: [.leftMouseUp, .rightMouseUp])
        button.imagePosition = .imageLeft
        show(picture: defaults.data(forKey: Saved.picture))
    }

    @objc private func refreshLater() {
        DispatchQueue.main.async { [weak self] in self?.showTitle() }
    }

    /// 상단바에는 짧은 정보 하나만, 마우스를 올리면 전부 보여 준다
    private func showTitle() {
        let title = defaults.string(forKey: Saved.title) ?? "내 차"
        let wash = daysUntilWash().map { $0 == 0 ? "세차 D-DAY" : $0 > 0 ? "세차 D-\($0)" : "세차 D+\(-$0)" }
        let dirt = defaults.integer(forKey: Saved.dirt)
        let short = defaults.bool(forKey: Saved.hidesWash) ? nil : wash ?? (dirt > 0 ? "오염 \(dirt)%" : nil)
        statusItem.button?.title = " " + [String(title.prefix(12)), short].compactMap { $0 }.joined(separator: " · ")
        statusItem.button?.toolTip = [title, defaults.string(forKey: Saved.status), wash]
            .compactMap { $0 }.joined(separator: " · ")
    }

    private func daysUntilWash() -> Int? {
        guard let text = defaults.string(forKey: Saved.nextWash) else { return nil }
        let parts = text.split(separator: "-").compactMap { Int($0) }
        let calendar = Calendar(identifier: .gregorian)
        guard parts.count == 3,
              let date = calendar.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2]))
        else { return nil }
        return calendar.dateComponents([.day], from: calendar.startOfDay(for: Date()), to: date).day
    }

    private func show(picture: Data?) {
        showTitle()
        guard let button = statusItem.button else { return }
        if let picture, let car = Self.trimmed(picture) {
            let height: CGFloat = 18
            let width = height * CGFloat(car.width) / CGFloat(car.height)
            let image = NSImage(cgImage: car, size: NSSize(width: width, height: height))
            image.isTemplate = false
            button.image = image
            defaults.set(picture, forKey: Saved.picture)
        } else if button.image == nil {
            button.image = NSImage(systemSymbolName: "car.fill", accessibilityDescription: "내 차")
        }
    }

    /// 차 둘레의 투명한 여백을 잘라 상단바에서 차가 크게 보이게 한다
    private static func trimmed(_ png: Data) -> CGImage? {
        guard let image = NSBitmapImageRep(data: png)?.cgImage else { return nil }
        let width = image.width, height = image.height
        var pixels = [UInt8](repeating: 0, count: width * height * 4)
        let isDrawn = pixels.withUnsafeMutableBytes { buffer -> Bool in
            guard let context = CGContext(
                data: buffer.baseAddress, width: width, height: height, bitsPerComponent: 8,
                bytesPerRow: width * 4, space: CGColorSpaceCreateDeviceRGB(),
                bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
            return true
        }
        guard isDrawn else { return image }
        var left = width, right = -1, top = height, bottom = -1
        for y in 0..<height {
            for x in 0..<width where pixels[(y * width + x) * 4 + 3] > 24 {
                left = min(left, x)
                right = max(right, x)
                top = min(top, y)
                bottom = max(bottom, y)
            }
        }
        guard right >= left, bottom >= top else { return image }
        return image.cropping(to: CGRect(x: left, y: top, width: right - left + 1, height: bottom - top + 1))
    }

    @objc private func handleClick() {
        if NSApp.currentEvent?.type == .rightMouseUp {
            showMenu()
        } else if defaults.bool(forKey: Saved.floats) {
            if panel.isVisible { panel.orderOut(nil) } else { showPanel() }
        } else if popover.isShown {
            popover.performClose(nil)
        } else {
            showPopover()
        }
    }

    private func showPopover() {
        guard let button = statusItem.button, let controller = popover.contentViewController else { return }
        if !isPageReady { loadStudio() }
        host(webView, in: controller.view)
        popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
        NSApp.activate(ignoringOtherApps: true)
        controller.view.window?.makeKey()
    }

    // MARK: 화면 위에 띄우는 창

    private func makePanel() -> NSPanel {
        let panel = NSPanel(
            contentRect: NSRect(x: 0, y: 0, width: 420, height: 600),
            styleMask: [.titled, .closable, .resizable, .nonactivatingPanel],
            backing: .buffered, defer: true)
        panel.title = "나만의 자동차"
        panel.level = .floating
        // 모든 데스크탑과 전체 화면 앱 위에서도 보이게 한다
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        panel.hidesOnDeactivate = false
        panel.isReleasedWhenClosed = false
        panel.contentMinSize = NSSize(width: 340, height: 480)
        panel.delegate = self
        // 처음에는 상단바 바로 아래 오른쪽에 두고, 그 뒤에는 옮긴 자리와 크기를 기억한다
        if !panel.setFrameUsingName("CarBarPanel"), let area = NSScreen.main?.visibleFrame {
            panel.setFrameTopLeftPoint(NSPoint(x: area.maxX - panel.frame.width - 16, y: area.maxY - 8))
        }
        panel.setFrameAutosaveName("CarBarPanel")
        return panel
    }

    private func showPanel() {
        guard let content = panel.contentView else { return }
        popover.performClose(nil)
        if !isPageReady { loadStudio() }
        host(webView, in: content)
        panel.makeKeyAndOrderFront(nil)
    }

    /// 꾸미기 화면은 하나뿐이라 상단바 아래 창과 떠 있는 창이 번갈아 쓴다
    private func host(_ view: NSView, in container: NSView) {
        guard view.superview !== container else { return }
        view.removeFromSuperview()
        view.frame = container.bounds
        view.autoresizingMask = [.width, .height]
        container.addSubview(view)
    }

    private func setFloating(_ floats: Bool) {
        defaults.set(floats, forKey: Saved.floats)
        if floats { showPanel() } else { panel.orderOut(nil) }
        tellPageWhetherItFloats()
    }

    @objc private func toggleFloating() {
        setFloating(!defaults.bool(forKey: Saved.floats))
    }

    /// 창의 닫기 단추를 누르면 다시 상단바 아래에서 열리게 한다
    func windowWillClose(_ notification: Notification) {
        defaults.set(false, forKey: Saved.floats)
        tellPageWhetherItFloats()
    }

    private func tellPageWhetherItFloats() {
        guard isPageReady else { return }
        webView.callAsyncJavaScript(
            "window.dispatchEvent(new CustomEvent('car-bar-floating', { detail: floats }))",
            arguments: ["floats": defaults.bool(forKey: Saved.floats)],
            in: nil, in: .page, completionHandler: nil)
    }

    private func showMenu() {
        let menu = NSMenu()
        menu.addItem(withTitle: "새로고침", action: #selector(loadStudio), keyEquivalent: "").target = self
        menu.addItem(withTitle: "사이트 주소 바꾸기…", action: #selector(changeSite), keyEquivalent: "").target = self
        menu.addItem(.separator())
        let floating = menu.addItem(
            withTitle: "화면 위에 띄워 두기", action: #selector(toggleFloating), keyEquivalent: "")
        floating.target = self
        floating.state = defaults.bool(forKey: Saved.floats) ? .on : .off
        let wash = menu.addItem(withTitle: "세차 정보 표시", action: #selector(toggleWashInfo), keyEquivalent: "")
        wash.target = self
        wash.state = defaults.bool(forKey: Saved.hidesWash) ? .off : .on
        if #available(macOS 13.0, *) {
            let login = menu.addItem(withTitle: "맥을 켤 때 자동 실행", action: #selector(toggleLogin), keyEquivalent: "")
            login.target = self
            login.state = SMAppService.mainApp.status == .enabled ? .on : .off
        }
        menu.addItem(.separator())
        menu.addItem(withTitle: "종료", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "")
        // 메뉴를 붙여 두면 왼쪽 클릭도 메뉴를 열기 때문에 한 번 쓰고 뗀다
        statusItem.menu = menu
        statusItem.button?.performClick(nil)
        statusItem.menu = nil
    }

    @objc private func toggleWashInfo() {
        defaults.set(!defaults.bool(forKey: Saved.hidesWash), forKey: Saved.hidesWash)
        showTitle()
    }

    /// 처음 켰을 때만 자동 실행을 등록한다. 그 뒤에는 메뉴에서 고른 대로 둔다
    private func startAtLoginOnFirstRun() {
        guard #available(macOS 13.0, *), !defaults.bool(forKey: Saved.askedLogin) else { return }
        defaults.set(true, forKey: Saved.askedLogin)
        do { try SMAppService.mainApp.register() } catch { NSLog("CarBar: 자동 실행을 등록하지 못했습니다. %@", "\(error)") }
    }

    @available(macOS 13.0, *)
    @objc private func toggleLogin() {
        do {
            if SMAppService.mainApp.status == .enabled {
                try SMAppService.mainApp.unregister()
            } else {
                try SMAppService.mainApp.register()
                if SMAppService.mainApp.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
            }
        } catch {
            NSApp.activate(ignoringOtherApps: true)
            NSAlert(error: error).runModal()
        }
    }

    @objc private func changeSite() {
        let alert = NSAlert()
        alert.messageText = "카워시 가이드 주소"
        alert.informativeText = "개발 중에는 \(defaultSite), 배포한 뒤에는 그 주소를 넣어 주세요."
        let field = NSTextField(frame: NSRect(x: 0, y: 0, width: 280, height: 24))
        field.stringValue = site.absoluteString
        alert.accessoryView = field
        alert.addButton(withTitle: "저장")
        alert.addButton(withTitle: "취소")
        NSApp.activate(ignoringOtherApps: true)
        guard alert.runModal() == .alertFirstButtonReturn,
              let url = URL(string: field.stringValue.trimmingCharacters(in: .whitespaces)),
              ["http", "https"].contains(url.scheme ?? ""), url.host != nil
        else { return }
        defaults.set(url.absoluteString, forKey: Saved.site)
        loadStudio()
    }

    /// 메뉴가 없는 앱에서도 이름 입력 칸의 복사·붙여넣기가 되도록 한다
    private func setUpEditMenu() {
        let edit = NSMenu(title: "편집")
        edit.addItem(withTitle: "오려두기", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "복사", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "붙여넣기", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "모두 선택", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        let item = NSMenuItem()
        item.submenu = edit
        let menu = NSMenu()
        menu.addItem(item)
        NSApp.mainMenu = menu
    }

    // MARK: 꾸미기 화면

    private func setUpWebView() {
        let configuration = WKWebViewConfiguration()
        configuration.userContentController.add(self, name: "carBar")
        webView = WKWebView(frame: NSRect(x: 0, y: 0, width: 420, height: 600), configuration: configuration)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        let controller = NSViewController()
        controller.view = NSView(frame: webView.frame)
        host(webView, in: controller.view)
        popover.contentViewController = controller
        popover.contentSize = webView.frame.size
        popover.behavior = .transient
    }

    @objc private func loadStudio() {
        isPageReady = false
        guard var parts = URLComponents(url: site, resolvingAgainstBaseURL: false) else { return }
        parts.path = "/widget"
        parts.queryItems = [URLQueryItem(name: "mode", value: "tuning")]
        if let url = parts.url { webView.load(URLRequest(url: url)) }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        isPageReady = webView.url?.host == site.host
        shareTunedCarWithPage()
        tellPageWhetherItFloats()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code == NSURLErrorCancelled { return }
        webView.loadHTMLString("""
        <body style="background:#020617;color:#e2e8f0;font:14px -apple-system;padding:24px;line-height:1.6">
        <b>카워시 가이드에 연결하지 못했습니다.</b><br>
        사이트가 켜져 있는지 확인한 뒤 상단바의 차를 오른쪽 클릭해 <b>새로고침</b>을 누르세요.<br>
        주소가 다르면 <b>사이트 주소 바꾸기</b>에서 고칠 수 있습니다.</body>
        """, baseURL: nil)
    }

    /// 새 창으로 여는 링크는 기본 브라우저로 보낸다
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, ["http", "https"].contains(url.scheme ?? "") {
            NSWorkspace.shared.open(url)
        }
        return nil
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let text = message.body as? String else { return }
        if text == "toggle-floating" { return toggleFloating() }
        _ = receive(Data(text.utf8), isOwnPage: true)
    }

    /// 꾸미기 화면이 가진 차보다 최신일 때만 바꾼다
    private func shareTunedCarWithPage() {
        guard isPageReady, let state = defaults.string(forKey: Saved.tunedCar) else { return }
        webView.callAsyncJavaScript(
            """
            let own = null;
            try { own = JSON.parse(localStorage.getItem(key)); } catch {}
            if ((own?.updatedAt ?? 0) >= (JSON.parse(state).updatedAt ?? 0)) return;
            localStorage.setItem(key, state);
            window.dispatchEvent(new StorageEvent('storage', { key }));
            """,
            arguments: ["key": "car_wash_tuned_car_v1", "state": state],
            in: nil, in: .page, completionHandler: nil)
    }

    private func receive(_ body: Data, isOwnPage: Bool = false) -> Receipt {
        guard let update = try? JSONDecoder().decode(CarUpdate.self, from: body) else { return .unreadable }
        // 세차 정보는 어느 차가 최신인지와 관계없이 받는다
        if let dirt = update.dirtScore { defaults.set(dirt, forKey: Saved.dirt) }
        if let date = update.nextWashDate { defaults.set(date, forKey: Saved.nextWash) }

        let head = TunedCarHead(update.tunedCarState)
        let savedAt = TunedCarHead(defaults.string(forKey: Saved.tunedCar))?.updatedAt ?? 0
        if let head, (head.updatedAt ?? 0) < savedAt {
            showTitle()
            return .stale
        }
        // 안쪽 화면은 켜지면서 저장된 차를 다시 그린다. 웹에서 "내 차"를 골라 둔 동안에는 무시한다
        if isOwnPage && head?.widgetSubject != "tuned" { return .accepted }
        if let state = update.tunedCarState, head != nil { defaults.set(state, forKey: Saved.tunedCar) }
        defaults.set(update.modelNameKo, forKey: Saved.title)
        defaults.set(update.statusText, forKey: Saved.status)
        show(picture: update.snapshotDataUrl
            .flatMap { $0.hasPrefix("data:image/png;base64,") ? $0.split(separator: ",").last : nil }
            .flatMap { Data(base64Encoded: String($0)) })
        if !isOwnPage { shareTunedCarWithPage() }
        return .accepted
    }

    // MARK: 브라우저에서 보내는 차 받기 (이 맥 안에서만 접속 가능)

    private func startSyncServer() {
        let parameters = NWParameters.tcp
        parameters.allowLocalEndpointReuse = true
        parameters.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: syncPort)
        guard let listener = try? NWListener(using: parameters) else { return }
        listener.newConnectionHandler = { [weak self] connection in
            connection.start(queue: .main)
            self?.read(connection, received: Data())
        }
        listener.stateUpdateHandler = { state in
            if case .failed(let error) = state {
                NSLog("CarBar: 17321 포트를 열지 못했습니다. 예전 상단바 앱이 켜져 있으면 종료해 주세요. %@", "\(error)")
            }
        }
        listener.start(queue: .main)
        self.listener = listener
    }

    private func read(_ connection: NWConnection, received: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 65_536) { [weak self] chunk, _, isComplete, error in
            guard let self else { return }
            var data = received
            if let chunk { data.append(chunk) }
            if data.count > maxRequestBytes {
                self.reply(connection, status: "413 Payload Too Large", origin: nil)
            } else if let request = Self.parse(data) {
                self.answer(connection, request)
            } else if isComplete || error != nil {
                connection.cancel()
            } else {
                self.read(connection, received: data)
            }
        }
    }

    private struct Request {
        var line: String
        var headers: [String: String]
        var body: Data
    }

    /// 요청이 끝까지 도착하기 전에는 nil
    private static func parse(_ data: Data) -> Request? {
        guard let end = data.range(of: Data("\r\n\r\n".utf8)) else { return nil }
        let lines = String(decoding: data[..<end.lowerBound], as: UTF8.self).components(separatedBy: "\r\n")
        var headers: [String: String] = [:]
        for line in lines.dropFirst() {
            guard let colon = line.firstIndex(of: ":") else { continue }
            headers[line[..<colon].lowercased()] =
                line[line.index(after: colon)...].trimmingCharacters(in: .whitespaces)
        }
        let length = max(0, Int(headers["content-length"] ?? "0") ?? 0)
        let body = data[end.upperBound...]
        guard body.count >= length else { return nil }
        return Request(line: lines.first ?? "", headers: headers, body: Data(body.prefix(length)))
    }

    private func answer(_ connection: NWConnection, _ request: Request) {
        // 다른 웹사이트가 상단바를 바꾸지 못하게 한다
        guard let origin = request.headers["origin"], let host = URL(string: origin)?.host,
              ["localhost", "127.0.0.1", site.host ?? ""].contains(host)
        else { return reply(connection, status: "403 Forbidden", origin: nil) }
        if request.line.hasPrefix("OPTIONS ") {
            reply(connection, status: "204 No Content", origin: origin)
        } else if request.line.hasPrefix("POST /sync ") {
            switch receive(request.body) {
            case .accepted: reply(connection, status: "204 No Content", origin: origin)
            case .stale: reply(connection, status: "409 Conflict", origin: origin)
            case .unreadable: reply(connection, status: "400 Bad Request", origin: origin)
            }
        } else if request.line.hasPrefix("GET /car ") {
            let answer = CarAnswer(tunedCarState: defaults.string(forKey: Saved.tunedCar))
            reply(connection, status: "200 OK", origin: origin, body: try? JSONEncoder().encode(answer))
        } else {
            reply(connection, status: "404 Not Found", origin: origin)
        }
    }

    private func reply(_ connection: NWConnection, status: String, origin: String?, body: Data? = nil) {
        var head = "HTTP/1.1 \(status)\r\nContent-Length: \(body?.count ?? 0)\r\nConnection: close\r\n"
        if body != nil { head += "Content-Type: application/json; charset=utf-8\r\nCache-Control: no-store\r\n" }
        if let origin {
            head += "Access-Control-Allow-Origin: \(origin)\r\nVary: Origin\r\n"
            head += "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\n"
            head += "Access-Control-Allow-Private-Network: true\r\n"
        }
        connection.send(content: Data((head + "\r\n").utf8) + (body ?? Data()), completion: .contentProcessed { _ in
            connection.cancel()
        })
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
