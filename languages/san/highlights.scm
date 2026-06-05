; highlights.scm — San.js syntax highlighting
;
; Captures map to Zed's standard theme scopes. Reference:
; https://zed.dev/docs/extensions/languages#syntax-highlighting

; ───── comments ─────
(comment) @comment

; ───── tag delimiters & names ─────
[
  "<"
  ">"
  "</"
  "/>"
] @punctuation.bracket

(tag_name) @tag

; Block-level SFC tags — render like keywords so they pop visually.
(template_start_tag (tag_name) @keyword)
(template_end_tag   (tag_name) @keyword)
(script_start_tag   (tag_name) @keyword)
(script_end_tag     (tag_name) @keyword)
(style_start_tag    (tag_name) @keyword)
(style_end_tag      (tag_name) @keyword)

; Custom components (kebab-case with hyphen) — flag as type-ish.
((tag_name) @type
  (#match? @type "^[a-z][a-z0-9]*-[a-z0-9-]+$"))

; ───── attributes ─────
(normal_attribute (attribute_name) @attribute)
(shorthand_bind_attribute (attribute_name) @attribute)
(shorthand_on_attribute   (attribute_name) @attribute)

(directive_marker) @keyword.operator
(directive_name) @function.builtin

; Attribute string values
(quoted_attribute_value) @string
(unquoted_attribute_value) @string
"=" @punctuation.delimiter

; ───── interpolation & two-way binding ─────
[
  "{{"
  "}}"
  "{="
  "=}"
] @punctuation.special

(interpolation (expression) @embedded)
(two_way_binding (expression) @embedded)

; ───── plain text inside template ─────
(text) @text

; ───── raw bodies (will be re-highlighted via injections) ─────
(raw_script_text) @string.special
(raw_style_text)  @string.special
