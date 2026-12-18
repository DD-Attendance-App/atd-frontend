import { registerPlugin } from '@capacitor/core'

export type SaveSpreadsheetResult = {
  saved: boolean
  cancelled?: boolean
  uri?: string
}

export interface AttivroDocumentExportPlugin {
  saveSpreadsheet(options: { fileName: string; base64: string }): Promise<SaveSpreadsheetResult>
}

export const AttivroDocumentExport = registerPlugin<AttivroDocumentExportPlugin>('AttivroDocumentExport', {
  web: () => import('./attivro-document-export.web').then(m => new m.AttivroDocumentExportWeb()),
})