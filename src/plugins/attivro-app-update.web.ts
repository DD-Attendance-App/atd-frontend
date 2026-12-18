import { WebPlugin } from '@capacitor/core'
import type { AttivroAppUpdatePlugin } from './attivro-app-update'

export class AttivroAppUpdateWeb extends WebPlugin implements AttivroAppUpdatePlugin {
  async getAppVersion() {
    return { versionName: '0.0.0', versionCode: 0 }
  }

  async downloadApk(): Promise<{ path: string; sha256: string; sizeBytes: number }> {
    throw this.unimplemented('downloadApk')
  }

  async cancelDownload() {
    return undefined
  }

  async verifyApk() {
    return { ok: false, reason: 'web' }
  }

  async getInstallCapability() {
    return { canInstall: false, needsPermission: false }
  }

  async openInstallPermissionSettings() {
    throw this.unimplemented('openInstallPermissionSettings')
  }

  async installApk(): Promise<import('./attivro-app-update').InstallApkResult> {
    throw this.unimplemented('installApk')
  }

  async deleteApk() {
    return undefined
  }

  async addListener() {
    return { remove: async () => {} }
  }
}