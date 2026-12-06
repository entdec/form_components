import { Controller } from "@hotwired/stimulus"

// A text field in an input group: clicking its prefix or suffix focuses the
// input, as clicking its label does.
export default class extends Controller {
  focus(event) {
    const input = this.element.querySelector("input")
    if (!input || input.disabled) return

    event.preventDefault()
    input.focus()
  }
}
