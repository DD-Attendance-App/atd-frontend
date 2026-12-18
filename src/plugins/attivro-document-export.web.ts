import { WebPlugin } from '@capacitor/core'
import type { AttivroDocumentExportPlugin } from './attivro-document-export'

export class AttivroDocumentExportWeb extends WebPlugin implements AttivroDocumentExportPlugin {
  async saveSpreadsheet() {
    return { saved: false, cancelled: true }
  }
}