// 맥 상단바의 빈 공간에 "나만의 자동차"를 보여 주는 앱.
// 차를 누르면 바로 아래에 꾸미기 화면이 열리고, 그 안에서 차량 선택과 튜닝을 한다.
import AppKit
import Network
import WebKit

private let defaultSite = "http://localhost:3000"
private let syncPort: NWEndpoint.Port = 17321
private let maxRequestBytes = 1_000_000

private enum Saved {
    static let site = "siteAddress"
    static let title = "lastTitle"
    static let picture = "lastPicture"
}

/// 웹 화면이 보내는 내용. `ScreenWidgetLauncher`의 자동 전송과 `widget-bridge.ts`가 같은 형식을 쓴다.
private struct CarUpdate: Decodable {
    var modelNameKo: String
    var statusText: String?
    var snapshotDataUrl: String?
    /// 브라우저에서 꾸민 차를 그대로 넘길 때만 들어 있는 저장 데이터
    var tunedCarState: String?
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private let statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    private let popover = NSPopover()
    private var webView: WKWebView!
    private var listener: NWListener?
    private var isPageReady = false
    private var pendingState: String?

    private var site: URL {
        let saved = UserDefaults.standard.string(forKey: Saved.site) ?? defaultSite
        return URL(string: saved) ?? URL(string: defaultSite)!
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        setUpEditMenu()
        setUpWebView()
        setUpStatusItem()
        startSyncServer()
        loadStudio()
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
        let defaults = UserDefaults.standard
        show(title: defaults.string(forKey: Saved.title) ?? "내 차",
             status: nil,
             picture: defaults.data(forKey: Saved.picture))
    }

    private func show(title: String, status: String?, picture: Data?) {
        guard let button = statusItem.button else { return }
        button.title = " " + String(title.prefix(12))
        button.toolTip = [title, status].compactMap { $0 }.joined(separator: " · ")
        UserDefaults.standard.set(title, forKey: Saved.title)
        if let picture, let car = Self.trimmed(picture) {
            let height: CGFloat = 18
            let width = height * CGFloat(car.width) / CGFloat(car.height)
            let image = NSImage(cgImage: car, size: NSSize(width: width, height: height))
            image.isTemplate = false
            button.image = image
            UserDefaults.standard.set(picture, forKey: Saved.picture)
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
        } else if popover.isShown {
            popover.performClose(nil)
        } else if let button = statusItem.button {
            if !isPageReady { loadStudio() }
            popover.show(relativeTo: button.bounds, of: button, preferredEdge: .minY)
            NSApp.activate(ignoringOtherApps: true)
            popover.contentViewController?.view.window?.makeKey()
        }
    }

    private func showMenu() {
        let menu = NSMenu()
        menu.addItem(withTitle: "새로고침", action: #selector(loadStudio), keyEquivalent: "").target = self
        menu.addItem(withTitle: "사이트 주소 바꾸기…", action: #selector(changeSite), keyEquivalent: "").target = self
        menu.addItem(.separator())
        menu.addItem(withTitle: "종료", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "")
        // 메뉴를 붙여 두면 왼쪽 클릭도 메뉴를 열기 때문에 한 번 쓰고 뗀다
        statusItem.menu = menu
        statusItem.button?.performClick(nil)
        statusItem.menu = nil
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
        UserDefaults.standard.set(url.absoluteString, forKey: Saved.site)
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
        controller.view = webView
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
        if isPageReady, let state = pendingState {
            pendingState = nil
            applyTunedCar(state)
        }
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
        _ = receive(Data(text.utf8))
    }

    private func applyTunedCar(_ state: String) {
        guard isPageReady else {
            pendingState = state
            loadStudio()
            return
        }
        webView.callAsyncJavaScript(
            """
            localStorage.setItem(key, state);
            window.dispatchEvent(new StorageEvent('storage', { key }));
            """,
            arguments: ["key": "car_wash_tuned_car_v1", "state": state],
            in: nil, in: .page, completionHandler: nil)
    }

    private func receive(_ body: Data) -> Bool {
        guard let update = try? JSONDecoder().decode(CarUpdate.self, from: body) else { return false }
        let picture = update.snapshotDataUrl
            .flatMap { $0.hasPrefix("data:image/png;base64,") ? $0.split(separator: ",").last : nil }
            .flatMap { Data(base64Encoded: String($0)) }
        show(title: update.modelNameKo, status: update.statusText, picture: picture)
        if let state = update.tunedCarState { applyTunedCar(state) }
        return true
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
            reply(connection, status: receive(request.body) ? "204 No Content" : "400 Bad Request", origin: origin)
        } else {
            reply(connection, status: "404 Not Found", origin: origin)
        }
    }

    private func reply(_ connection: NWConnection, status: String, origin: String?) {
        var head = "HTTP/1.1 \(status)\r\nContent-Length: 0\r\nConnection: close\r\n"
        if let origin {
            head += "Access-Control-Allow-Origin: \(origin)\r\nVary: Origin\r\n"
            head += "Access-Control-Allow-Methods: POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\n"
            head += "Access-Control-Allow-Private-Network: true\r\n"
        }
        connection.send(content: Data((head + "\r\n").utf8), completion: .contentProcessed { _ in
            connection.cancel()
        })
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
