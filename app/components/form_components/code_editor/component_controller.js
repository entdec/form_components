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

    const { EditorState, EditorView, basicSetup, HighlightStyle, syntaxHighlighting, tags } = codemirror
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
        colors(EditorView),
        syntaxHighlighting(highlighting(HighlightStyle, tags)),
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

// CodeMirror's colours from CSS variables, CodeMirror's own light ones when
// they aren't set: its theme's CSS isn't in a cascade layer, so a host's
// stylesheet can't override it, but it can set these (a dark mode, its own
// tokens) on the field or anything around it
function colors(EditorView) {
  const color = (name, fallback) => `var(--form-code-editor-${name}, ${fallback})`
  return EditorView.theme({
    "&": { color: color("text", "inherit") },
    ".cm-content": { caretColor: color("text", "black") },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: color("text", "black") },
    // The gutter is the field's, without a band or a line of its own; it's
    // above the content (sticky), so an opaque one would hide the field's edge
    ".cm-gutters": { backgroundColor: color("gutter", "transparent"), color: color("muted", "#6c6c6c"), border: "none" },
    // The current line only while editing: across the gutter and the line, rounded
    ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "transparent" },
    "&.cm-focused .cm-activeLine": { backgroundColor: color("active-line", "#f3f4f6"), borderRadius: "0 0.375rem 0.375rem 0" },
    // Each gutter (line numbers, folding) marks the line: rounded only at the first's start, so it's one band
    "&.cm-focused .cm-activeLineGutter": { backgroundColor: color("active-line", "#f3f4f6"), color: color("text", "inherit") },
    "&.cm-focused .cm-gutter:first-child .cm-activeLineGutter": { borderRadius: "0.375rem 0 0 0.375rem" },
    ".cm-selectionBackground": { backgroundColor: color("selection", "#d9d9d9") },
    "&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": { backgroundColor: color("selection", "#d7d4f0") },
    ".cm-tooltip": { backgroundColor: color("popover", "#f5f5f5"), color: color("text", "inherit"), borderColor: color("line", "#bbb") },
    ".cm-tooltip-autocomplete ul li[aria-selected]": { backgroundColor: color("selected", "#17c"), color: color("selected-text", "white") },
    ".cm-completionDetail, .cm-completionInfo": { color: color("muted", "inherit") }
  })
}

// Every language's code in the same few kinds (keyword, tag, attribute,
// string, number, comment, type, function, special, punctuation, meta), as
// classes (cm-hl-keyword), coloured in component.css from CSS variables
// (--form-code-editor-keyword …), light and dark, which a host may set: in
// place of CodeMirror's own colours, which are fixed and light
function highlighting(HighlightStyle, tags) {
  const kind = (name, ...matching) => ({ tag: matching, class: `cm-hl-${name}` })
  return HighlightStyle.define([
    kind("keyword", tags.keyword, tags.operatorKeyword, tags.controlKeyword, tags.definitionKeyword, tags.moduleKeyword, tags.modifier),
    kind("tag", tags.tagName),
    kind("attribute", tags.attributeName, tags.propertyName),
    kind("string", tags.string, tags.special(tags.string), tags.regexp, tags.character, tags.url),
    kind("number", tags.number, tags.bool, tags.atom, tags.null),
    kind("comment", tags.comment),
    kind("type", tags.typeName, tags.className, tags.namespace),
    kind("function", tags.function(tags.variableName), tags.function(tags.propertyName), tags.macroName),
    kind("special", tags.special(tags.variableName), tags.self, tags.labelName),
    kind("punctuation", tags.operator, tags.punctuation, tags.angleBracket),
    kind("meta", tags.meta, tags.processingInstruction, tags.documentMeta),
    kind("heading", tags.heading),
    kind("strong", tags.strong),
    kind("emphasis", tags.emphasis),
    kind("link", tags.link),
    kind("invalid", tags.invalid)
  ])
}
