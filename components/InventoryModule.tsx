// EXTRACT of a large file. Only the marked regions are real; edit inside them only and keep the marker lines.
// Everything else of the file exists unchanged around them (do not redefine names used but not shown here).

// ==== BEGIN r00 imports ====
import React, { useState, useEffect, useMemo } from 'react';
import { dataService } from '../services/dataService';
import { InventoryItem, CustomerOrder, Supplier, OrderStatus, CustomerOrderItem, ManufacturingComponent, AppConfig, User } from '../types';
import { getItemEffectiveQty, isStockOrder, getOrderPoType, getPoTypeConfig, PoClassification, objList, lowerText, plainText, numOf } from '../utils';
import { SortableTable, ColumnDef } from './SortableTable';
import { useLanguage, LanguageProvider } from '../contexts/LanguageContext';
import { LanguageToggle } from './LanguageToggle';
import { InventoryOpeningBalance } from './InventoryOpeningBalance';
import {
  NO_SUPPLIER, lotKey, lotsForView, viewForSupplier, matchesSearch, orderItemLots, partLots, partShare, partReceived, partConsumed, partInView, lineBelongsTo, intakeView,
  showOpeningFallback, isolate, SHOWN_LABELS, qtyForms, amountForms, matchesShown, round3, stockRows,
} from '../utils/lotView';
import { noSupplierText, supplierLabel, namedLots, supplierWords, lotQtyWords, timerState, timerWords, componentHit, lineView, deliverView } from '../utils/stockSearch';

// ==== END r00 ====

// ==== BEGIN r01 small-helpers ====
// Helper: check if a component belongs to a trade order/item (must not appear in component stock)
const isItemTrade = (inv: InventoryItem, orders: CustomerOrder[]): boolean => {
  if (!inv.orderRef) return false;
  const order = orders.find(o => o.internalOrderNumber === inv.orderRef || o.customerReferenceNumber === inv.orderRef);
  if (order) {
    if (isStockOrder(order)) return false;
    if (getOrderPoType(order) === 'Trade') return true;
    const hasTrade = order.items.some(it =>
      it.productionType === 'TRADING' &&
      (objList(it.components).some(c => c.inventoryItemId === inv.id || c.componentNumber === inv.sku || c.description === inv.description) ||
       it.orderNumber === inv.sku || it.description === inv.description)
    );
    if (hasTrade) return true;
  }
  return false;
};

// Helper: unit value for a finished product item in product stock (hub)
const getProductUnitValue = (item: CustomerOrderItem): number => {
  if (item.pricePerUnit && item.pricePerUnit > 0) return item.pricePerUnit;
  if (item.realCost && item.realCost > 0) return item.realCost;
  const compTotal = objList(item.components).reduce((s, c) => s + ((c.quantity || 0) * (c.unitCost || 0)), 0);
  const effQty = getItemEffectiveQty(item) || 1;
  if (compTotal > 0 && effQty > 0) return compTotal / effQty;
  return 0;
};
// ==== END r01 ====

// ==== BEGIN r02 record-history ====
    const matchedComponents: { order: CustomerOrder; item: CustomerOrderItem; comp: ManufacturingComponent }[] = [];
    allOrders.forEach(o => {
      (o.items || []).forEach(it => {
        objList(it.components).forEach(c => {
          const isMatch =
            (invItem && c.inventoryItemId === invItem.id) ||
            (plainText(c.componentNumber) && partNumber && partNumber !== 'N/A' && lowerText(c.componentNumber).trim() === partNumber.trim().toLowerCase()) ||
            (plainText(c.description) && plainText(description) && lowerText(c.description).trim() === lowerText(description).trim()) ||
            (plainText(c.poNumber) && poNumber && plainText(c.poNumber).trim().toUpperCase() === poNumber.trim().toUpperCase()) ||
            (orderRef && orderRef !== 'STOCK' && (o.internalOrderNumber === orderRef || o.customerReferenceNumber === orderRef));
          // with a supplier filter only the parts with units under that filter make up the history
          if (isMatch && (partInView(c, supplierFilter) || (!isStockOrder(o) && partReserved(c, supplierFilter) > 0))) {
            matchedComponents.push({ order: o, item: it, comp: c });
          }
        });
      });
    });

// ==== END r02 ====

// ==== BEGIN r03 load-data ====
  const loadData = async () => {
    const [invData, orderData, suppData] = await Promise.all([
      dataService.getInventory(),
      dataService.getOrders(),
      dataService.getSuppliers()
    ]);
    setItems(stockRows(invData));
    setAllOrders(orderData);
    setSuppliers(suppData);
    setLoading(false);
  };
// ==== END r03 ====

// ==== BEGIN r04 incoming-list ====
  const transitComponents = useMemo(() => {
    const list: { order: CustomerOrder, item: CustomerOrderItem, comp: ManufacturingComponent }[] = [];
    allOrders.forEach(order => {
      if (order.status === OrderStatus.REJECTED) return;
      order.items.forEach(item => {
        objList(item.components).forEach(comp => {
          if (comp.status === 'ORDERED' || comp.status === 'ORDERED_FOR_STOCK') {
            if (!supplierFilter || lotKey(comp) === supplierFilter) {
              list.push({ order, item, comp });
            }
          }
        });
      });
    });
    return list;
  }, [allOrders, supplierFilter]);
// ==== END r04 ====
