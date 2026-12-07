# Form components

A form builder for Rails whose fields are view components (ViewComponent,
Stimulus, Tailwind CSS v4), as a Rails engine: labels, text fields of every
type, text areas, a rich text area (Tiptap), check boxes, radio buttons and
their collections, selects, a combobox, ratings, scales, color and file
fields, a submit button and nested forms. Each field has its
label (marked when the attribute is required), a description, and its errors.

The fields are Rails' own: every helper takes the arguments Rails' form
builder takes, and renders its input with Rails' helper, so names, ids,
values, options, hidden fields and nested forms are exactly as with Rails.
The components add their look and their extras around it. Helpers without a
component (`select`, `hidden_field`, `range_field`, …) are Rails' as they are.

## Installation

In the Gemfile:

```ruby
gem "form_components", github: "entdec/form_components"
```

The engine adds its pins to the importmap. Register the controllers with the
host's Stimulus application:

```js
import { registerFormComponents } from "form_components"
registerFormComponents(window.Stimulus)
```

And include the styles in the host's Tailwind CSS (tailwindcss-rails v4), in
`app/assets/tailwind/application.css`:

```css
@import "../builds/tailwind/form_components";
```

### What the host provides

- A `primary` color in its Tailwind theme (`--color-primary-50` to `-950`),
  whose `-600` has a contrast of at least 4.5:1 with white (the submit
  button's text, a scale's number picked) and with the page (the nested
  form's add button).
- The `@tailwindcss/forms` plugin (`@plugin "@tailwindcss/forms";`), which
  draws a select's arrow and a checked check box's checkmark.
- An `auto-dark` variant, for the components' dark mode, so the host decides
  which pages have one. Follow the OS everywhere with:

  ```css
  @custom-variant auto-dark (@media (prefers-color-scheme: dark));
  ```

  or keep it off with `@custom-variant auto-dark (&:where(.never-dark, .never-dark *));`
- [Font Awesome](https://fontawesome.com), for the icons (`fas`, `fal`); the
  rich text area's toolbar has its own, [Lucide](https://lucide.dev)'s.
- [Propshaft](https://github.com/rails/propshaft), which resolves the flags'
  `url("/form_components/flags/nl.svg")` in the stylesheet to the gem's images.
  The flags are [flag-icons](https://flagicons.lipis.dev)' (4:3, vendored),
  as `fi fi-nl`, also for the host's own use.

### Bundling with esbuild

Instead of the importmap, a bundler resolves these imports to the gem:

- `form_components` to `app/javascript/form_components/application.js`
- `form_components/components/<name>/component_controller` to
  `app/components/form_components/<name>/component_controller.js`
- `form_components/components/<name>/<file>` (as `country_field/country_picker`)
  to `app/components/form_components/<name>/<file>.js`
- `form_components/jscolorpicker` to
  `vendor/javascript/form_components/jscolorpicker/colorpicker.js`, and
  `form_components/tiptap`, `form_components/codemirror` and
  `form_components/signature_pad` to `vendor/javascript/form_components/<name>.js`

## Usage

```erb
<%= form_with model: @post, builder: FormComponents::FormBuilder do |f| %>
  <%= f.text_field :title, placeholder: "A title", description: "Shown on top", leading_icon: "fas fa-heading" %>
  <%= f.email_field :email, corner_hint: "Optional" %>
  <%= f.text_area :body, label: false %>
  <%= f.check_box :published %>
  <%= f.collection_radio_buttons :kind, Kind.all, :id, :name, {description_method: :hint}, {class: "mine"} %>
  <%= f.select :category, Post::CATEGORIES, {include_blank: true}, description: "Where it goes" %>
  <%= f.rating_field :rating %>
  <%= f.color_field :color, swatches: ["#e6007e", "#1e40af"], default: "#e6007e" %>
  <%= f.file_field :logo, accept: "image/*", preview: @post.logo %>
  <%= f.submit %>
<% end %>
```

### As the default form builder

To use it without `builder:`, for the whole app, in `config/application.rb`:

```ruby
config.action_view.default_form_builder = "FormComponents::FormBuilder"
```

Or for a controller and its subclasses:

```ruby
class ApplicationController < ActionController::Base
  default_form_builder FormComponents::FormBuilder
end
```

App-wide, it's also the builder for engines' views that don't name one, so
those forms change too; per controller, for engines' controllers that inherit
from it. `builder:` still picks another builder for a form, like
`ActionView::Helpers::FormBuilder` for Rails' own fields.

### Fields

Each helper takes Rails' arguments, and these extras in its options, which
Rails doesn't get:

- **Every field**: `label:` (a text, or false for none) and `description:`,
  shown below it. A label is Rails' `label`, so its text comes from
  `helpers.label.<model>.<attribute>` too. `hide_label: true` keeps the label
  for screen readers only; with `label: false` the input needs a name of its
  own (`aria: {label: …}`) or a label elsewhere.
- **Text fields**: `text_field`, `password_field`, `search_field`,
  `date_field`, `time_field`,
  `datetime_field`, `datetime_local_field`, `month_field`, `week_field`,
  `url_field`, `email_field` and `number_field`, with `leading_icon:`,
  `corner_hint:`, and `prefix:` and `suffix:` (see below). `text_area`
  (`textarea`) with `corner_hint:`.
- **Prefix and suffix**: a text field's `prefix:` and `suffix:` (a text, or
  HTML-safe content) put it in an input group: one box with the text before
  or after the input, muted on a tint, which can't be edited and isn't sent.

  ```erb
  <%= f.text_field :name, suffix: ".example.com" %>
  <%= f.number_field :price, prefix: "€" %>
  ```

  The input takes the width the addons leave them; an addon stays on one
  line, cut off with an ellipsis when there's no room, its whole text in its
  title. The box takes the field's outline, errors (red all round), focus,
  and a locked field's tint, and its corners in a field group. The addons
  describe the input (`aria-describedby`, after its errors and description,
  ids `<id>_prefix` and `<id>_suffix`), and clicking one focuses the input,
  which needs JS (the text field's controller).
- **Rich text area**: `rich_text_area` (`rich_textarea`) is a
  [Tiptap](https://tiptap.dev) editor instead of Rails' Trix (vendored, see
  [Development](#development)), for an Action Text attribute (`has_rich_text`)
  or one that holds HTML. The HTML is in Rails' `text_area`, with Rails' name,
  id and options, out of sight: the label points at it, the browser checks it
  when it's required, and it hands its focus to the editor. `toolbar:` names
  its buttons, with `:|` between groups, or is `false` for none:

  ```erb
  <%= f.rich_text_area :content, toolbar: %i[heading | bold italic link | bullet_list ordered_list] %>
  ```

  The buttons are `heading` (a menu of paragraph and headings 1–3), `bold`,
  `italic`, `underline`, `strike`, `code`, `link` (⌘K), `bullet_list`,
  `ordered_list`, `blockquote`, `code_block`, `horizontal_rule`,
  `align_left`, `align_center`, `align_right`, `align_justify`, `image`,
  `undo` and `redo`; the default is
  `%i[heading | bold italic underline strike | link | bullet_list ordered_list blockquote | image | undo redo]`,
  set for the app with `FormComponents::RichTextArea::Component.default_toolbar`.
  The editor allows only the formatting of its toolbar, also when pasting or
  typing Markdown. The toolbar is a bubble menu: small, over the text while
  some is selected (Tiptap's BubbleMenu), so the field stays quiet while
  it's written in. `bubble: false` puts it above the field instead (for the
  app: `FormComponents::RichTextArea::Component.default_bubble = false`),
  where it keeps to one row: when it doesn't fit, its groups go from the end
  into a More menu (⋯), with their buttons' names, all but the first group. `image` uploads an image, also a pasted or dropped one,
  with Active Storage's direct uploads, when the host has Active Storage (or
  as Rails takes them, `data: {direct_upload_url:, blob_url_template:}`); a
  form submitted while one uploads waits for it. On an Action Text attribute
  an image is an attachment, as with Trix; elsewhere an `<img>` with the
  blob's URL. Other attachments an Action Text attribute has from Trix are
  left out. `placeholder:` shows while it's empty, `class:` is the editor's
  and `corner_hint:` as a text area; translate the buttons' titles in
  `form_components.rich_text_area` (`bold`, `bullet_list`, …,
  `heading_level`, `paragraph`, `url`, `apply`, `remove_link`, `more` (More's
  button), `add`, the image button's text). The buttons are light, with Lucide's icons, as
  Tiptap's own editor has them. Like the
  color field it needs JS; `upload-error` is dispatched
  (`form-components--rich-text-area:upload-error`) when an upload fails, with
  an alert unless it's prevented.
- **Code editor**: `code_editor` (`editor`, as Satis') is a
  [CodeMirror](https://codemirror.net) editor (vendored) for code, with
  `lang:` (`sql`, `json`, `yaml`, `liquid`, `markdown`, `javascript`, `html`,
  `css`; none for plain text) and `height:` (CSS, `12rem` by default, or
  `FormComponents::CodeEditor::Component.default_height`), scrolling beyond
  it. The code is in Rails' text area, out of sight, as the rich text
  area's; `readonly:` or `disabled:` make it read-only. CodeMirror is loaded
  when the first editor shows. It needs JS.

  ```erb
  <%= f.code_editor :sql, lang: :sql, height: "24rem" %>
  ```

  A language of the app's own is registered in Ruby and in JavaScript, and
  gets `lang_options:` (as JSON) for what it needs, such as what to complete
  or where to check the code:

  ```ruby
  FormComponents::CodeEditor::Component.register_language(:smartql)
  ```

  ```js
  import { registerCodeEditorLanguage } from "form_components"
  registerCodeEditorLanguage("smartql", () => import("smartql"))

  // smartql.js
  export default function (codemirror, { options, element }) {
    const { LRLanguage, LanguageSupport, LRParser, styleTags, tags, autocompletion, linter } = codemirror
    return [new LanguageSupport(…), autocompletion(…), linter(…)]
  }
  ```

  Its colours are CSS variables, CodeMirror's light ones when not set, for a
  dark mode or the app's own tokens (CodeMirror's theme isn't in a cascade
  layer, so a stylesheet can't override it otherwise):
  `--form-code-editor-background`, `-text`, `-muted`, `-line`, `-gutter`,
  `-active-line`, `-selection`, `-popover`, `-selected`, `-selected-text`.

  A language's loader runs when the first editor in it shows. It builds on the
  bundle's exports (`form_components/codemirror`), never on CodeMirror of its
  own: a second copy of `@codemirror/state` or `@lezer/common` breaks the
  editor. A Lezer grammar's parser (`lezer-generator`) imports `LRParser`
  from `@lezer/lr`, so import it from `form_components/codemirror` instead.
- **Signature field**: `signature_field` (`signature`, as Satis') draws a
  signature with [signature_pad](https://github.com/szimek/signature_pad)
  (vendored) and sends it as an SVG file in Rails' file field, out of sight,
  for an Active Storage attachment. `width:` and `height:` are the pad's size
  (400 × 200), at most the field's width. The signature there shows under the
  pad until a new one is drawn; undo and clear in a menu (…), clear also removing
  the signature there when the record takes `remove_<attribute>`. Serving
  SVG as an image needs it out of Active Storage's
  `content_types_to_serve_as_binary`. Translate the buttons' titles in
  `form_components.signature_field` (`more`, `undo`, `clear`). It needs JS.
- **Telephone field**: `telephone_field` (`phone_field`) takes Rails'
  arguments, with a country picker before the number: a flag and the
  country's calling code, and a list of countries to search, `priority_countries:`
  (`%w[nl de be fr gb]`) on top, named in `I18n.locale`. It sends the number
  with the code, as `+31123456789` (without the national `0`, but Italy's),
  in a hidden field with Rails' name; the number is typed in Rails'
  telephone field, with its id and options. A number with a code picks its
  country, also when typed or pasted (`+44 20…`, `0044 20…`); one without, as
  a plain field saved it, is shown as it is, with `country:` (`"nl"`). Set
  the defaults for the app with
  `FormComponents::TelephoneField::Component.default_country` and
  `.default_priority_countries`; translate `form_components.telephone_field.country`
  and `.search`. Like the color field it needs JS; `text_field :phone, type: "tel"`
  is a plain one. `corner_hint:` as a text field.
- **Money field**: `money_field`, for [money-rails](https://github.com/RubyMoney/money-rails)'
  `monetize`: the currency picked at the field's start, from a list as the
  telephone field's countries, with their names in `I18n.locale` (the
  browser's), searched as typed, `priority_currencies:` (`%w[EUR USD GBP]`) on
  top; then the amount in Rails' text field (`inputmode="decimal"`, a
  placeholder of zero in the locale with the currency's decimals). The
  currency is sent in Rails' hidden field for `<attribute>_currency`
  (`currency_method:` another). It's shown by its symbol, the money gem's,
  or with `currency_display: :code` by its code (one without a symbol always
  by its code). `currencies:` are the codes to pick from, the money gem's ISO
  4217 ones by default (not BTC or USDC); `default_currency:` (`"EUR"`)
  while the record has none.
  `fixed_currency: true` shows the currency without letting it be changed,
  sent as it is. Set the defaults for the app with
  `FormComponents::MoneyField::Component.default_currencies`,
  `.default_priority_currencies`, `.default_currency` and
  `.default_currency_display`. The currency's errors show with the amount's.
  Translate `form_components.money_field.currency` and `.search`. Picking a
  currency needs JS. `corner_hint:` as a text field.
- **Country field**: `country_field` picks a country from the same list as
  the telephone field's, with flags and names in `I18n.locale` (the
  browser's), `priority_countries:` on top, and sends its ISO 3166 code in
  capitals (`NL`) in Rails' hidden field; a code in any case is read. Not
  required, it can be cleared. `placeholder:` while there's none
  (`form_components.country_field.placeholder`), and `.search`, `.clear`.
  A code set on the hidden field by other JS, with a change event, is shown
  as picked. It needs JS.
- **Check boxes and radio buttons**: `check_box` (`checkbox`), with its hidden
  unchecked value, `multiple:` and the rest as Rails, and `switch: true` to
  look like a switch (still the check box, with `role="switch"`, no JS), a
  check in its knob when it's on and a cross when it's off;
  `radio_button`.
- **Collections**: `collection_check_boxes` and `collection_radio_buttons` in a
  fieldset, with the label as its legend and the description and errors once;
  `description_method:` (a method name or a proc, as `value_method`) gives each
  item a description of its own. With a block, the block renders the items, as
  with Rails.
- **Selects**: `select`, `collection_select`, `grouped_collection_select`,
  `time_zone_select` and `weekday_select`, as Rails'; the extras go in either
  hash, `options` or `html_options`. The arrow is `@tailwindcss/forms`'.
  `depends_on:` (a field of the same form, or several) shows only the
  option groups for those fields' values: each group says which values it's
  for in an attribute named after the field (`data-role` for `:role`), and a
  group without one is for any value. A choice that no longer fits is
  cleared, the only option left chosen, each with a change event, so selects
  can depend on each other in a chain. In a nested form a field is the
  row's own. Without JS all groups show.

  ```erb
  <%= f.select :role, Member::ROLES %>
  <%= f.select :function, [["Players", [["Keeper", "keeper"], …], {data: {role: "player"}}], …],
        {include_blank: true}, depends_on: :role %>
  ```
- **Combobox**: `combobox`, [hotwire_combobox](https://hotwirecombobox.com)'s,
  when the host has that gem, with its arguments; our label replaces its own.
  With `multiselect_chip_src:` it picks several, as chips, which it asks
  that path for as a Turbo Stream (so the page needs Turbo, `window.Turbo`):
  ```erb
  <%= f.combobox :destinations, Trip::CITIES, multiselect_chip_src: chips_path %>
  ```
  ```erb
  <%# chips.turbo_stream.erb, for params[:combobox_values], comma-separated %>
  <%= combobox_selection_chips_for @cities, display: :itself, value: :itself %>
  ```
- **Rating**: `rating_field` gives stars from 1 to `max:` (5), and
  **scale**: `scale_field` a row of numbers, `in:` (1..5), with `min_label:`
  and `max_label:` at its ends. Both are Rails' `collection_radio_buttons` of
  their numbers, so they send a number, or an empty value when none is
  picked, and need no JS.
- **Color field**: a color as `#rrggbb`, picked with JS Color Picker by
  Zygomatic (vendored, MIT), with `swatches:` to pick with one click and
  `default:` shown while it's empty. Unlike Rails' `color_field` it is a text
  field (Rails' `text_field`, so its name, id and options are Rails'), and it
  can be cleared: empty stays empty, where Rails sends `#000000`, so it can
  mean the default color.
- **File field**: Rails' (which makes the form multipart), with `preview:`, an
  Active Storage attachment to show above it.
- **Submit**: Rails' `submit`, named after the record as Rails names it.

### Fieldsets

`fieldset` (`field_set`) groups fields in a card, as Rails' `field_set_tag`
(`legend`, `options`), with `description:` and `legend_position:`, where the
heading goes: `:above` the card (the default), `:inside` it, on its first
line, or `:beside` it, with the description, in a column of its own on wider
screens (as settings pages have it). The legend is for screen readers; the
heading shown is a copy, as a fieldset draws its own legend on its border.
It's not a field, so it renders in any form, too:
`render FormComponents::Fieldset::Component.new("Pricing", legend_position: :inside)`.

```erb
<%= f.fieldset "Pricing", description: "What a sponsor pays" do %>
  <%= f.text_field :price %>
<% end %>
```

A field with errors is wrapped as Rails wraps it
(`ActionView::Base.field_error_proc`); in a component the wrapper takes no
place (`.form-component .field_with_errors { display: contents }`).

### Field groups

`field_group` puts fields in one box, as a card's number, expiry and CVC, or
a country and a postal code: a fieldset with the legend as their label, as
Rails' `field_set_tag` (`legend`, `options`) with `description:`. Each field
is below the one before, or in a `field_row` beside each other, their
outlines on each other's, the box's corners rounded. The fields' labels are
for screen readers only, so a placeholder shows what goes where; their
descriptions and errors are below the box, with their ids, so they still
describe their inputs. The legend is marked when one of them is required.

```erb
<%= f.field_group "Card details" do %>
  <%= f.text_field :card_number, placeholder: "Card number" %>
  <%= f.field_row do %>
    <%= f.text_field :card_expiry, placeholder: "MM / YY" %>
    <%= f.text_field :card_cvc, placeholder: "CVC" %>
  <% end %>
<% end %>
```

The text fields, text areas, selects, and the country, telephone and money
fields can be in one. The box's corners are its first and last field's (or
row's), so a hidden field goes outside it.

### The app's own components

`FormComponents::FormBuilder.register` adds a helper for a component of the
app's: its block gets the helper's arguments and returns the component, and
runs in the builder (`self`, `object`, `@template`); the helper renders it,
with its own block as the content. Registering a name again replaces it, so
it can be done in a `to_prepare`, as the app's components reload:

```ruby
# config/initializers/form_components.rb
Rails.application.config.to_prepare do
  FormComponents::FormBuilder.register(:image_upload) do |method = :photo, **options|
    ImageUpload::Component.new(form: self, attribute: method, **options)
  end
end
```

```erb
<%= f.image_upload :logo, shape: :square %>
```

### Required fields

A field's label is marked when its attribute has a presence validator, and
its input gets `required`, for the browser to check, when the validator
holds for the record as it is (its `if:` and `unless:`). Not for a check box
that is one of several or of a collection, which would each have to be
checked, nor for a file field, as a file there already isn't sent again.
`required: false` leaves both out, and `required: true` gives both without a
validator (such as a nested record's field its parent requires).

A field that can't be changed (`readonly:` or `disabled:`) isn't required,
and looks it: on a tint with a dashed edge, a read-only one still focusable.
`disabled:` takes it out of the tab order and isn't sent; `readonly:` is
focused, read out and sent.

Where the label is marked but the browser doesn't check it (a validator's
`if:` that doesn't hold now), the input gets `aria-required="true"`, for
screen readers. An input that can't have it (a radio button, a file field,
the signature pad, the country field's button) has "(required)" in its label
for them (`form_components.required`), as has a collection's legend, unless
each of its radio buttons is required.

Pass the validation context to the form to count those `on:` it too (those
without `on:` count in every context, as Rails runs them):

```erb
<%= form_with model: @post, builder: FormComponents::FormBuilder, validation_context: :publish do |f| %>
```

### Error summary

`error_summary` lists the form's errors above its fields, each a link to its
field (a `belongs_to`'s to its foreign key's), as the W3C's
[forms tutorial](https://www.w3.org/WAI/tutorials/forms/notifications/) has
it. It shows only when there are errors, and has the focus (`autofocus`), so
a screen reader reads it when the page shows again after a form that didn't
save. `title:` replaces its heading, "There are 2 errors in this form"
(`form_components.error_summary.title`, with `one` and `other`).

```erb
<%= form_with model: @post, builder: FormComponents::FormBuilder do |f| %>
  <%= f.error_summary %>
  …
```

### Accessibility

The fields follow the W3C's [forms tutorial](https://www.w3.org/WAI/tutorials/forms/):

- Every input has a label (Rails' `label`, `for` its id), a group of radio
  buttons or check boxes a fieldset with a legend; an input of JS (the rich
  text area, the code editor, the signature pad, the pickers' buttons) is
  named by the label too (`aria-labelledby`).
- An input is described by its errors and its description
  (`aria-describedby`), and has `aria-invalid`. A check box's or radio
  button's description describes it, without being part of its label.
- Icons are hidden from screen readers; buttons with only an icon have a
  name (`aria-label`, translatable).
- The country lists are a combobox with a listbox (arrow keys, Enter,
  Escape); the rich text area's toolbar is one stop for Tab, its buttons one
  after another with the arrow keys, Home and End, its heading and More menus
  with the arrow keys and Escape back to their button; the signature field's menu
  is a disclosure, and gives the focus back to its button; adding an item to
  a nested form focuses its first field, removing one the add button.
- The color picker's toggle and dialog are named, and its dialog opens with
  the focus on its hex field, for the keyboard; JS Color Picker puts the
  input in its button, which axe reports as nested controls.
- The heading menu of the rich text area is a disclosure too: Enter opens it
  with the focus on the current item, the arrow keys, Home and End move,
  Escape closes it.
- `error_summary` lists a form's errors, each a link to its field, and has
  the focus when the page shows them.
- Drawing a signature needs a pointer, as WCAG allows for a signature
  (2.1.1); offer another way to sign (a name typed, say) where that matters.

What the host does: a `lang` on `<html>`, a page title that says when the
form has errors, and a `primary` color with enough contrast (see
[What the host provides](#what-the-host-provides)).

Checked with axe-core in Chrome on the dummy app's page, and by the tests in
`test/components/accessibility_test.rb`.

Left to do:

- Contrast of the controls' edges: inputs', check boxes' and radio buttons'
  borders and a rating's stars not picked are gray-300, about 1.5:1 on
  white, where WCAG asks 3:1 (1.4.11). Gray-400 or -500 would do, and look
  heavier.
- JS Color Picker's input in its button (nested controls): only a fork of
  it, or a picker of our own, takes it out.
- The dummy app's `primary` (a light green) hasn't the contrast it asks of
  a host: its submit and add buttons fail.
- axe again since the toolbar became Lucide's with a heading menu, and a
  pass with a screen reader (VoiceOver) over the pickers, the editors and
  the error summary; axe finds only part of what's wrong.
- Whether Tab leaves the code editor, as it should, rather than indenting.
- hotwire_combobox's `aria-controls`, which axe can't confirm (its markup,
  not ours).
- A system test that runs axe over the dummy app's page (as it is, with a
  menu open, after a form that didn't save), for CI, once the contrast and
  the color picker are settled or their rules left out.

### Nested forms

For a has_many association with `accepts_nested_attributes_for`:

```erb
<%= f.nested_form :sections do |nf| %>
  <% nf.with_item do |sf| %>
    <div class="section-wrapper" data-new-record="<%= sf.object.new_record? %>">
      <%= sf.hidden_field :_destroy %>
      <%= sf.text_field :title %>
      <button type="button" data-action="form-components--nested-form#remove">Remove</button>
    </div>
  <% end %>
  <% nf.with_add_button do %>
    <button type="button">Add section</button>
  <% end %>
<% end %>
```

The add button adds a new item from a template, the remove button removes a
new item, or hides a saved one and marks it to be destroyed. Options:
`placeholder:` (the token replaced in the template, `NEW_SECTION`),
`wrapper_selector:` (an item's wrapper, `.section-wrapper`), `new_record:`
(the template's record, the association's `new`) and `add_label:` (for the
default add button).

## Development

```sh
bundle install
bundle exec rake test
bundle exec standardrb
```

The tests run in the dummy app (`test/dummy`), which shows every component on
one page, and what its form sends:

```sh
cd test/dummy && bin/rails server
```

`/articles/new` there has a rich text area on an Action Text attribute,
with what it stores and how that renders.

`test/form_builders/rails_parity_test.rb` renders each helper with Rails' own
form builder and with this one, and compares their form controls.

Tiptap, and Active Storage's `DirectUpload`, are vendored as one ES module,
`vendor/javascript/form_components/tiptap.js`, CodeMirror with its
languages as another, `codemirror.js`, and signature_pad as
`signature_pad.js`; flag-icons' flags are copied into
`app/assets/images/form_components/flags`, with their classes in
`app/assets/stylesheets/form_components/flags.css`, and the toolbar's Lucide
icons into `app/assets/images/form_components/icons`, each with its license.
To update them:

```sh
cd script/vendor && npm install && node build.mjs
```

## License

MIT, see MIT-LICENSE. JS Color Picker is MIT too, see
`vendor/javascript/form_components/jscolorpicker/LICENSE`, and so are the
vendored Tiptap, Active Storage, CodeMirror and signature_pad JavaScript, and
flag-icons' flags (`app/assets/images/form_components/flags/LICENSE`).
