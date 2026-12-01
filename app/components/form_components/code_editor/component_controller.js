import { Controller } from "@hotwired/stimulus"
import { loadCodeEditorLanguage } from "form_components/components/code_editor/languages"

// A CodeMirror editor on the text area's code, which it keeps up to date,
// with an input event as typing in the text area would. CodeMirror is loaded
// when the first editor connects, a language of the host's
// (registerCodeEditorLanguage) when the first editor in it does.
export default class extends Controller {
  static targets = ["editor", "input"]
  static values = { lang: String, langOptions: Object, height: String, readOnly: Boolean, attributes: Object }

  async connect() {
    const codemirror = await import("form_components/codemirror")
    const custom = this.langValue ? await loadCodeEditorLanguage(this.langValue) : null
    if (!this.element.isConnected || this.editor) return

    const { EditorState, EditorView, basicSetup } = codemirror
    const language = custom ? null : codemirror[this.langValue]
    const extensions = custom ? [custom(codemirror, { options: this.langOptionsValue, element: this.element })].flat() : []
    this.editorTarget.replaceChildren()
    this.editor = new EditorView({
      doc: this.inputTarget.value,
      parent: this.editorTarget,
      extensions: [
        basicSetup,
        EditorView.lineWrapping,
        EditorView.theme({ "&": { height: this.heightValue }, ".cm-scroller": { overflow: "auto" } }),
        EditorView.contentAttributes.of(this.attributesValue),
        EditorState.readOnly.of(this.readOnlyValue),
        EditorView.editable.of(!this.readOnlyValue),
        ...(language ? [language()] : []),
        ...extensions,
        EditorView.updateListener.of((update) => { if (update.docChanged) this.save() })
      ]
    })
  }

  disconnect() {
    this.editor?.destroy()
    this.editor = null
  }

  save() {
    this.inputTarget.value = this.editor.state.doc.toString()
    this.inputTarget.dispatchEvent(new Event("input", { bubbles: true }))
  }

  focus() {
    this.editor?.focus()
  }
}
