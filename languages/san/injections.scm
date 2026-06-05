; injections.scm — route <script> / <style> / interpolations to other grammars.
;
; Zed reads `language` capture as the target grammar id and `content` as the
; range to re-parse. The target grammar must be installed (JS/CSS ship with
; Zed by default).

; <script> body → JavaScript.
; If the user later uses <script lang="ts"> we'd switch on the attribute;
; deferred until the TS grammar handling is needed.
((script_block
   (raw_script_text) @content)
 (#set! "language" "javascript"))

; <style> body → CSS.
((style_block
   (raw_style_text) @content)
 (#set! "language" "css"))

; {{ expr }} → JavaScript expression.
((interpolation
   (expression) @content)
 (#set! "language" "javascript"))

; {= expr =} → JavaScript expression.
((two_way_binding
   (expression) @content)
 (#set! "language" "javascript"))

; Quoted attribute values on directive / shorthand attributes hold JS too.
; Only the inner text (no quotes) is injected.
((directive_attribute
   (quoted_attribute_value (attribute_value) @content))
 (#set! "language" "javascript"))

((shorthand_bind_attribute
   (quoted_attribute_value (attribute_value) @content))
 (#set! "language" "javascript"))

((shorthand_on_attribute
   (quoted_attribute_value (attribute_value) @content))
 (#set! "language" "javascript"))
