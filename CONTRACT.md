# Contract

## Files
- `utils/lotView.ts`: the whole real file, no imports, runs under Node 24. Its tests: `node test/lotView.test.mjs`.
- `components/InventoryModule.tsx`: an EXTRACT of a large file (marked regions only; it does not run alone). Edit inside
  the markers only and keep the marker lines.
- `utils.ts`: stub, read only. `objList(v)`: a value that is not a list reads as `[]`; entries that are null or not an
  object are left out. `objList([null, {a:1}, 5])` -> `[{a:1}]`; `objList(undefined)` -> `[]`.

## Stock records
`{ id, sku, quantityInStock?, quantity?, quantityReserved?, supplierLots?: {supplierId, supplierName, quantity, reserved}[] }`
- `quantity` is the old name of `quantityInStock`; old records have only `quantity`, or neither. The server reads the
  figure as `quantityInStock ?? quantity` (undefined and null both fall back to `quantity`); a result that is missing
  or not a finite number counts as 0; numbers stored as text are read as numbers; 3 decimals.
- A figure can be below zero (a shortage). The server stores no lot for a shortage, so such a record has
  `supplierLots: []` or no `supplierLots` at all.
- Code outside the regions calls `record.quantityInStock.toLocaleString()` in the table view: every loaded record must
  hold a number there.
- The supplier cell of a record says "No supplier recorded" when `lotsForView(record, '')` is empty or its lot has
  `supplierId: null`.

## Used inside the regions, defined elsewhere (do not write them)
`useMemo`, `dataService.getInventory/getOrders/getSuppliers` (async, each returns a list), the `set...` state setters,
`getOrderPoType`, `isStockOrder`, `getItemEffectiveQty`, `partReserved`, `lowerText`, `OrderStatus`.
Orders: `{ status, items: [{ productionType, components?: (part | null)[] }] }`; a stored parts list can hold an empty
(null) entry. The server skips such entries.
