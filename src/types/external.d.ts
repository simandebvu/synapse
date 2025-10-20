declare module 'pdfjs-dist' {
  export const version: string

  export interface GlobalWorkerOptionsType {
    workerSrc: string
    standardFontDataUrl?: string
    workerPort?: unknown
  }

  export const GlobalWorkerOptions: GlobalWorkerOptionsType

  export interface TextItem {
    str: string
  }

  export interface TextMarkedContent {
    str?: undefined
  }

  export interface TextContent {
    items: Array<TextItem | TextMarkedContent>
  }

  export interface PDFPageProxy {
    getTextContent(): Promise<TextContent>
  }

  export interface PDFDocumentProxy {
    numPages: number
    getPage(pageNumber: number): Promise<PDFPageProxy>
    destroy(): Promise<void>
  }

  export interface PDFDocumentLoadingTask {
    promise: Promise<PDFDocumentProxy>
    destroy(): Promise<void>
  }

  export function getDocument(options: { data: ArrayBuffer }): PDFDocumentLoadingTask
}

declare module 'mammoth' {
  export interface MammothMessage {
    type: string
    message: string
  }

  export interface MammothResult {
    value: string
    messages: MammothMessage[]
  }

  export interface ExtractRawTextOptions {
    arrayBuffer: ArrayBuffer
  }

  export function extractRawText(options: ExtractRawTextOptions): Promise<MammothResult>

  const mammoth: {
    extractRawText: typeof extractRawText
  }

  export default mammoth
}
