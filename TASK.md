# Task: three faults on the stock screens

Read CONTRACT.md. Fix only these; change nothing else.

1. `utils/lotView.ts`, `viewForSupplier(items, filter)` with `filter === NO_SUPPLIER`: a record whose figure is below
   zero is left out, although it is labelled "No supplier recorded". It must be listed, with `quantityInStock` = its
   (negative) figure and `quantityReserved` = its reserved figure. This holds for a record with `supplierLots: []` and
   for one with no `supplierLots`. So for consistent records the `quantityInStock` sums of all filters (each supplier
   plus NO_SUPPLIER) add up to the sum of all records. Unchanged: a record at 0 stays out of every filter; a supplier
   filter lists only records holding a lot of that supplier (now also when that lot's figure is below zero); `''`
   returns the input as is; the input is never changed.
2. `utils/lotView.ts`: add `export function stockRows(list: any[]): any[]`. It returns the stock records with
   `quantityInStock` always a finite number, read as the server reads it (CONTRACT.md), rounded with `round3`. Example:
   `[{quantity: 7}, {}, {quantityInStock: 0, quantity: 9}]` -> figures `7, 0, 0`. Other fields are kept; the input list
   and records are not changed; a value that is not a list gives `[]`; entries that are not objects are left out.
   In `components/InventoryModule.tsx`, `loadData` must hand `stockRows(...)` of the loaded records to `setItems`
   (add `stockRows` to the import from `../utils/lotView`).
3. `components/InventoryModule.tsx`: one empty (null) entry in the parts list of any order blanks the whole page
   ("Cannot read properties of null (reading 'status')"). Every read of a parts list in the marked regions must skip
   empty entries (use `objList`): `isItemTrade`, `getProductUnitValue`, the record history and `transitComponents`.
   With real entries the results stay exactly as they are now.

Keep the names of the functions and constants in the regions.

Success: `node test/lotView.test.mjs` still passes (node 24) and a new file `test/stockRows.test.mjs` shows, with
made-up data: a below-zero record under NO_SUPPLIER (both forms) and the sums adding up; a record with only `quantity`
and one with no figure; a null entry beside real parts.
