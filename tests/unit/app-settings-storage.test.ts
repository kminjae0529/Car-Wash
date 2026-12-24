import { describe, expect, it, beforeEach } from 'vitest';
import {
  DEFAULT_APP_SETTINGS,
  getClientAppSettingsSnapshot,
  getServerAppSettingsSnapshot,
  resetAppSettings,
  updateAppSettings,
} from '@/lib/app-settings-storage';

describe('app-settings-storage', () => {
  beforeEach(() => {
    resetAppSettings();
  });

  it('returns default settings snapshot on server and initial client load', () => {
    expect(getServerAppSettingsSnapshot()).toEqual(DEFAULT_APP_SETTINGS);
    expect(getClientAppSettingsSnapshot()).toEqual(DEFAULT_APP_SETTINGS);
  });

  it('updates and persists nearby radius, wash cycle, and alert flags', () => {
    const updated = updateAppSettings((prev) => ({
      ...prev,
      nearbyRadiusMinutes: 15,
      washCycleDays: 21,
      weatherAlertEnabled: false,
      showDirtMarkersByDefault: false,
    }));

    expect(updated).toEqual({
      nearbyRadiusMinutes: 15,
      washCycleDays: 21,
      weatherAlertEnabled: false,
      showDirtMarkersByDefault: false,
    });
    expect(getClientAppSettingsSnapshot()).toEqual(updated);
  });

  it('restores defaults when resetAppSettings is called', () => {
    updateAppSettings((prev) => ({
      ...prev,
      nearbyRadiusMinutes: 20,
      washCycleDays: 30,
    }));
    const restored = resetAppSettings();
    expect(restored).toEqual(DEFAULT_APP_SETTINGS);
    expect(getClientAppSettingsSnapshot()).toEqual(DEFAULT_APP_SETTINGS);
  });
});
