// Languages of the host's own for the code editor, beside CodeMirror's
// (sql, json, yaml …). A language is registered by its name with a loader,
// so its code loads only when an editor uses it:
//
//   import { registerCodeEditorLanguage } from "form_components"
//   registerCodeEditorLanguage("smartql", () => import("smartql"))
//
// The loader returns (a module whose default export is) a function that gets
// the bundle's exports (form_components/codemirror: LRLanguage, LRParser,
// styleTags, autocompletion, linter …, so CodeMirror is loaded once) and the
// editor's { options, element }, and returns the editor's extensions
// for it. options are the field's lang_options:, as JSON.
const loaders = new Map()

export function registerCodeEditorLanguage(name, load) {
  loaders.set(name, load)
}

export async function loadCodeEditorLanguage(name) {
  const load = loaders.get(name)
  if (!load) return null

  const loaded = await load()
  return loaded?.default ?? loaded
}
