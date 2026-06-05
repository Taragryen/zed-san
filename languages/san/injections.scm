; injections.scm — route <script> / <style> / interpolations to other grammars.
;
; Patterns adapted from zed-extensions/vue. Tree-sitter query predicates
; can't do real if/else, so each lang= variant gets its own pattern and
; the "no lang" case uses #not-match? to avoid double-injection.

; ───────── <script> ─────────

; <script>  — no lang attribute → JS
((script_block
   (script_start_tag) @_tag
   (raw_script_text) @content)
 (#not-match? @_tag "lang=")
 (#set! "language" "javascript"))

; <script lang="js"> → JS
((script_block
   (script_start_tag
     (attribute
       (normal_attribute
         (attribute_name) @_lang
         (quoted_attribute_value
           (attribute_value) @_js))))
   (raw_script_text) @content)
 (#eq? @_lang "lang")
 (#eq? @_js "js")
 (#set! "language" "javascript"))

; <script lang="ts"> → TS
((script_block
   (script_start_tag
     (attribute
       (normal_attribute
         (attribute_name) @_lang
         (quoted_attribute_value
           (attribute_value) @_ts))))
   (raw_script_text) @content)
 (#eq? @_lang "lang")
 (#eq? @_ts "ts")
 (#set! "language" "typescript"))

; <script lang="tsx"|"jsx"> → TSX (Zed has it built-in)
((script_block
   (script_start_tag
     (attribute
       (normal_attribute
         (attribute_name) @_lang
         (quoted_attribute_value
           (attribute_value) @language))))
   (raw_script_text) @content)
 (#eq? @_lang "lang")
 (#any-of? @language "tsx" "jsx"))

; ───────── <style> ─────────

; <style>  — no lang attribute → CSS
((style_block
   (style_start_tag) @_tag
   (raw_style_text) @content)
 (#not-match? @_tag "lang=")
 (#set! "language" "css"))

; <style lang="…"> → @language passed through. Common Zed-recognized
; names: css, scss, less. If the user's Zed install lacks the matching
; grammar (e.g. less without an installed less extension) this just
; falls back to plain text — no error, just no highlight inside.
((style_block
   (style_start_tag
     (attribute
       (normal_attribute
         (attribute_name) @_lang
         (quoted_attribute_value
           (attribute_value) @language))))
   (raw_style_text) @content)
 (#eq? @_lang "lang"))

; ───────── interpolation & two-way binding ─────────
; Always treat embedded expressions as JS — TS-typed expressions in
; templates are uncommon and would slow down highlighting.
((interpolation
   (expression) @content)
 (#set! "language" "javascript"))

((two_way_binding
   (expression) @content)
 (#set! "language" "javascript"))

; ───────── attribute values containing JS ─────────
((directive_attribute
   (quoted_attribute_value (attribute_value) @content))
 (#set! "language" "javascript"))

((shorthand_bind_attribute
   (quoted_attribute_value (attribute_value) @content))
 (#set! "language" "javascript"))

((shorthand_on_attribute
   (quoted_attribute_value (attribute_value) @content))
 (#set! "language" "javascript"))
