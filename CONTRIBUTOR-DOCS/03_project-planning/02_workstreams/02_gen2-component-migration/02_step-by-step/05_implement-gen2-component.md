<!-- Generated breadcrumbs - DO NOT EDIT -->

[CONTRIBUTOR-DOCS](../../../../README.md) / [Project planning](../../../README.md) / [Workstreams](../../README.md) / [gen2 Component Migration](../README.md) / Step By Step / Add gen2 SWC component

<!-- Document title (editable) -->

# Add gen2 SWC component

<!-- Document content (editable) -->

- Create directory structure: `gen2/packages/swc/components/[component]/`
- Create `[Component].ts` file extending from `[Component]Base`
- Declare `static tagName` (and `static dependencies` if needed), and add the `swc-[component].ts` registration file
- Add the `RENDERING & STYLING` section with `static get styles()` and `render()`
- Add `API OVERRIDES` only if this class narrows a static or property from the base class
- Add `API ADDITIONS` only for visual properties that this class has and other classes extending the same base don't (see [Base vs concrete](../../../../02_style-guide/02_typescript/11_base-vs-concrete.md)); being new in Spectrum 2 is not a reason
- Put public properties, including properties that are new in Spectrum 2, in the base class, not here
