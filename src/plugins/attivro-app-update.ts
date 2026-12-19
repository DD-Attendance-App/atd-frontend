import { registerPlugin } from '@capacitor/core'

export type AppVersionInfo = {
  versionName: string
  versionCode: number
  /** Android applicationId (e.g. com.attivro.attendance.debug). */
  packageName?: string
}

export type ApkVerifyInput = {
  path: string
  packageName: string
  versionCode: number
  sha256?: string
  signingCertSha256?: string
}

export type ApkVerifyResult = {
  ok: boolean
  reason?: string
  packageName?: string
  versionCode?: number
  sha256?: string
  signingCertSha256?: string
}

export type DownloadProgress = {
  loaded: number
  total: number
  percent: number
}

export type InstallCapability = {
  canInstall: boolean
  needsPermission: boolean
}

export type InstallApkStatus = 'confirmed' | 'cancelled' | 'failed' | 'launched_only'

export type InstallApkResult = {
  launched: boolean
  needsPermission?: boolean
  status?: InstallApkStatus
  androidResultCode?: number
}

export interface AttivroAppUpdatePlugin {
  getAppVersion(): Promise<AppVersionInfo>
  downloadApk(options: { url: string; fileName: string }): Promise<{ path: string; sha256: string; sizeBytes: number }>
  cancelDownload(): Promise<void>
  verifyApk(options: ApkVerifyInput): Promise<ApkVerifyResult>
  getInstallCapability(): Promise<InstallCapability>
  openInstallPermissionSettings(): Promise<void>
  installApk(options: { path: string }): Promise<InstallApkResult>
  deleteApk(options: { path: string }): Promise<void>
  addListener(
    eventName: 'downloadProgress',
    listener: (event: DownloadProgress) => void,
  ): Promise<{ remove: () => void }>
}

export const AttivroAppUpdate = registerPlugin<AttivroAppUpdatePlugin>('AttivroAppUpdate', {
  web: () => import('./attivro-app-update.web').then(m => new m.AttivroAppUpdateWeb()),
})