export type ApiErrorBody = {
  code?: string
  update?: { android_min_version_name?: string; android_min_version_code?: number; web?: string }
}

export class ApiError extends Error {
  status: number
  code?: string
  update?: ApiErrorBody['update']
  constructor(message: string, status: number, body?: ApiErrorBody) {
    super(message)
    this.status = status
    this.code = body?.code
    this.update = body?.update
  }
}