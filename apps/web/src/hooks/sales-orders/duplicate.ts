import type { CreateSalesOrderPayload, SalesOrder } from "@/types/sales-order";

export function toDuplicateSalesOrderPayload(order: SalesOrder): CreateSalesOrderPayload {
  return {
    customerId: order.customerId,
    warehouseId: order.warehouseId,
    salesPerson: order.salesPerson,
    orderDate: new Date().toISOString(),
    expectedDeliveryDate: null,
    customerReference: null,
    internalReference: null,
    notes: order.notes,
    termsAndConditions: order.termsAndConditions,
    items: order.items.map((item) => ({
      productId: item.productId,
      description: item.description,
      quantityOrdered: item.quantityOrdered,
      unitPrice: item.unitPrice,
      discountAmount: item.discountAmount,
      taxRate: item.taxRate,
    })),
  };
}
