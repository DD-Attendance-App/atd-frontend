import { WebPlugin } from '@capacitor/core'
import type { AttivroAppUpdatePlugin, ApkVerifyInput, ApkVerifyResult, AppVersionInfo } from './attivro-app-update'

export class AttivroAppUpdateWeb extends WebPlugin implements AttivroAppUpdatePlugin {
  async getAppVersion(): Promise<AppVersionInfo> {
    return { versionName: '0.0.0', versionCode: 0 }
  }

  async downloadApk(): Promise<{ path: string; sha256: string; sizeBytes: number }> {
    throw this.unavailable('In-app APK updates are only available in the native Android app.')
  }

  async cancelDownload(): Promise<void> {
    /* noop */
  }

  async verifyApk(_options: ApkVerifyInput): Promise<ApkVerifyResult> {
    return { ok: false, reason: 'web' }
  }

  async installApk(): Promise<void> {
    throw this.unavailable('Install is not available on web.')
  }

  async deleteApk(): Promise<void> {
    /* noop */
  }
}