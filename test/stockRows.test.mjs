// Run: node test/stockRows.test.mjs (node 24). Made-up data only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { NO_SUPPLIER, lotKey, partInView, viewForSupplier, stockRows, orderItemLots } from '../utils/lotView.ts';
import { objList, plainText } from '../utils.ts';

let count = 0;
const scenario = async (name, fn) => { await fn(); count++; console.log('ok - ' + name); };
const figures = list => list.map(r => [r.id, r.quantityInStock, r.quantityReserved]);
const total = list => Math.round(list.reduce((s, r) => s + r.quantityInStock, 0) * 1000) / 1000;

const supplied = {
  id: 'a', quantityInStock: 8, quantityReserved: 2,
  supplierLots: [{ supplierId: 's1', supplierName: 'Alpha', quantity: 8, reserved: 2 }],
};
const shortEmptyLots = { id: 'b', quantityInStock: -3, quantityReserved: 1, supplierLots: [] };
const shortNoLots = { id: 'c', quantityInStock: -2.5, quantityReserved: 0 };
const atZero = { id: 'd', quantityInStock: 0, quantityReserved: 0, supplierLots: [] };
const loose = { id: 'e', quantityInStock: 4 };
const all = [supplied, shortEmptyLots, shortNoLots, atZero, loose];

await scenario('below-zero records are listed under "No supplier recorded", with and without supplierLots', () => {
  const before = JSON.stringify(all);
  assert.deepEqual(figures(viewForSupplier(all, NO_SUPPLIER)), [['b', -3, 1], ['c', -2.5, 0], ['e', 4, 0]]);
  assert.deepEqual(figures(viewForSupplier(all, 's1')), [['a', 8, 2]]);
  assert.equal(JSON.stringify(all), before);
});

await scenario('the sums of all filters add up to the sum of all records', () => {
  assert.equal(total(viewForSupplier(all, 's1')) + total(viewForSupplier(all, NO_SUPPLIER)), total(all));
});

await scenario('a supplier lot below zero is listed under its supplier only', () => {
  const row = { id: 'f', quantityInStock: -1, supplierLots: [{ supplierId: 's1', supplierName: 'Alpha', quantity: -1, reserved: 0 }] };
  assert.deepEqual(figures(viewForSupplier([row], 's1')), [['f', -1, 0]]);
  assert.deepEqual(viewForSupplier([row], 's2'), []);
  assert.deepEqual(viewForSupplier([row], NO_SUPPLIER), []);
});

await scenario('stockRows: every record holds a number, the input is left alone', () => {
  const input = [{ quantity: 7 }, {}, { quantityInStock: 0, quantity: 9 }, { quantityInStock: null, quantity: '2.5' },
    { quantityInStock: 'many', sku: 'X' }, { quantityInStock: 1.23456 }, null, 5, 'x'];
  const before = JSON.stringify(input);
  const rows = stockRows(input);
  assert.deepEqual(rows.map(r => r.quantityInStock), [7, 0, 0, 2.5, 0, 1.235]);
  assert.equal(rows[4].sku, 'X');
  assert.equal(JSON.stringify(input), before);
  for (const bad of [undefined, null, {}, 'abc', 3]) assert.deepEqual(stockRows(bad), []);
});

const part = { componentNumber: 'P-1', description: 'Made-up part', supplierId: 's1', supplierName: 'Alpha', quantity: 2, receivedQty: 2, unitCost: 5, status: 'ORDERED' };

await scenario('a null entry beside real parts: supplier lots of an order line', () => {
  const line = { productionType: 'TRADING', components: [null, part] };
  assert.deepEqual(orderItemLots(line, 0, 2).map(l => [l.supplierId, l.quantity]), [['s1', 2]]);
});

// The marked regions of the extract hold no JSX: run each with stand-ins for the names it takes from the rest of the file.
const source = readFileSync(new URL('../components/InventoryModule.tsx', import.meta.url), 'utf8');
const region = id => source.match(new RegExp(`// ==== BEGIN ${id} .*\\n([\\s\\S]*?)// ==== END ${id} `))?.[1];
const run = (id, scope, result) => new Function(...Object.keys(scope), stripTypeScriptTypes(region(id)) + '\nreturn ' + result)(...Object.values(scope));

if (['r01', 'r02', 'r03', 'r04'].every(region)) {
  const item = { productionType: 'TRADING', quantity: 2, components: [null, part] };
  const order = { internalOrderNumber: 'O-1', status: 'OPEN', items: [item] };

  await scenario('a null entry beside real parts: small helpers', () => {
    const scope = { objList, isStockOrder: () => false, getOrderPoType: () => 'Other', getItemEffectiveQty: i => i.quantity };
    const h = run('r01', scope, '{ isItemTrade, getProductUnitValue }');
    assert.equal(h.isItemTrade({ orderRef: 'O-1', sku: 'P-1' }, [order]), true);
    assert.equal(h.getProductUnitValue(item), 5);
  });

  await scenario('a null entry beside real parts: record history', () => {
    const scope = {
      objList, plainText, partInView, isStockOrder: () => false, partReserved: () => 0, lowerText: v => plainText(v).toLowerCase(),
      allOrders: [order], invItem: null, partNumber: 'P-1', description: '', poNumber: '', orderRef: '', supplierFilter: '',
    };
    assert.deepEqual(run('r02', scope, 'matchedComponents').map(m => m.comp), [part]);
  });

  await scenario('a null entry beside real parts: incoming list', () => {
    const scope = { objList, lotKey, useMemo: f => f(), OrderStatus: { REJECTED: 'REJECTED' }, allOrders: [order], supplierFilter: '' };
    assert.deepEqual(run('r04', scope, 'transitComponents').map(m => m.comp), [part]);
  });

  await scenario('loadData hands the read figures to setItems', async () => {
    let shown;
    const nothing = () => {};
    const scope = {
      stockRows, setAllOrders: nothing, setSuppliers: nothing, setLoading: nothing, setItems: v => { shown = v; },
      dataService: { getInventory: async () => [{ quantity: 7 }, {}], getOrders: async () => [], getSuppliers: async () => [] },
    };
    await run('r03', scope, 'loadData')();
    assert.deepEqual(shown.map(r => r.quantityInStock), [7, 0]);
  });
} else console.log('skipped - the region markers are not in this copy of InventoryModule.tsx');

console.log(count + ' scenarios passed');
