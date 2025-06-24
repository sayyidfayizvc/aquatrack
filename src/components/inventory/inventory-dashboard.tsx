"use client";

import { useState, useEffect, useCallback } from "react";
import { 
    InventoryState, 
    RefillEntry, 
    ItemPurchase,
    getStoredInventoryState, 
    saveInventoryState, 
    getStoredRefillHistory, 
    saveRefillHistory,
    getStoredItemPurchaseHistory,
    saveItemPurchaseHistory,
    calculateCansWithCustomers 
} from "@/lib/inventory";
import { InventoryStats } from "./inventory-stats";
import { RefillHistory } from "./refill-history";
import { OtherItems } from "./other-items";
import { useToast } from "@/hooks/use-toast";

export function InventoryDashboard() {
    const [inventoryState, setInventoryState] = useState<InventoryState>({ totalStockCans: 0, damagedCans: 0, dispensers: 0, stands: 0 });
    const [refillHistory, setRefillHistory] = useState<RefillEntry[]>([]);
    const [itemPurchaseHistory, setItemPurchaseHistory] = useState<ItemPurchase[]>([]);
    const [cansWithCustomers, setCansWithCustomers] = useState(0);
    const { toast } = useToast();

    const refreshData = useCallback(() => {
        setInventoryState(getStoredInventoryState());
        setRefillHistory(getStoredRefillHistory());
        setItemPurchaseHistory(getStoredItemPurchaseHistory());
        setCansWithCustomers(calculateCansWithCustomers());
    }, []);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    const handleInventorySave = (data: InventoryState) => {
        saveInventoryState(data);
        refreshData();
        toast({ title: "Inventory Updated", description: "Your inventory counts have been saved." });
    };

    const handleRefillSave = (newRefill: RefillEntry) => {
        const newHistory = [...refillHistory, newRefill];
        saveRefillHistory(newHistory);
        
        const newInventoryState = { ...inventoryState, totalStockCans: inventoryState.totalStockCans + newRefill.cans };
        saveInventoryState(newInventoryState);

        refreshData();
        toast({ title: "Refill Added", description: "New can refill has been logged." });
    };

    const handleRefillUpdate = (updatedRefill: RefillEntry) => {
        const originalRefill = refillHistory.find(r => r.id === updatedRefill.id);
        if (!originalRefill) return;

        const canDifference = updatedRefill.cans - originalRefill.cans;
        
        if (canDifference !== 0) {
            const newInventoryState = { ...inventoryState, totalStockCans: inventoryState.totalStockCans + canDifference };
            saveInventoryState(newInventoryState);
        }

        const newHistory = refillHistory.map(r => r.id === updatedRefill.id ? updatedRefill : r);
        saveRefillHistory(newHistory);
        
        refreshData();
        toast({ title: "Refill Updated", description: "Refill entry has been updated." });
    };

    const handleItemPurchaseSave = (newPurchase: ItemPurchase) => {
        const newHistory = [...itemPurchaseHistory, newPurchase];
        saveItemPurchaseHistory(newHistory);
        
        let newInventoryState: InventoryState;
        if (newPurchase.itemType === 'dispenser') {
            newInventoryState = { ...inventoryState, dispensers: inventoryState.dispensers + newPurchase.quantity };
        } else {
            newInventoryState = { ...inventoryState, stands: inventoryState.stands + newPurchase.quantity };
        }
        saveInventoryState(newInventoryState);

        refreshData();
        toast({ title: "Purchase Added", description: `New ${newPurchase.itemType} purchase has been logged.` });
    };

    const handleItemPurchaseUpdate = (updatedPurchase: ItemPurchase) => {
        const originalPurchase = itemPurchaseHistory.find(p => p.id === updatedPurchase.id);
        if (!originalPurchase) return;

        // If item type changed, we need to revert old and apply new
        if (originalPurchase.itemType !== updatedPurchase.itemType) {
            // Revert old
            const revertedState = { 
                ...inventoryState,
                [originalPurchase.itemType + 's']: inventoryState[originalPurchase.itemType === 'dispenser' ? 'dispensers' : 'stands'] - originalPurchase.quantity
            };
            // Apply new
            const finalState = {
                ...revertedState,
                [updatedPurchase.itemType + 's']: revertedState[updatedPurchase.itemType === 'dispenser' ? 'dispensers' : 'stands'] + updatedPurchase.quantity
            }
            saveInventoryState(finalState);
        } else {
            // If item type is the same, just adjust the quantity difference
            const quantityDifference = updatedPurchase.quantity - originalPurchase.quantity;
            if (quantityDifference !== 0) {
                const newInventoryState = { 
                    ...inventoryState, 
                    [updatedPurchase.itemType + 's']: inventoryState[updatedPurchase.itemType === 'dispenser' ? 'dispensers' : 'stands'] + quantityDifference 
                };
                saveInventoryState(newInventoryState);
            }
        }
        
        const newHistory = itemPurchaseHistory.map(p => p.id === updatedPurchase.id ? updatedPurchase : p);
        saveItemPurchaseHistory(newHistory);
        
        refreshData();
        toast({ title: "Purchase Updated", description: "Item purchase entry has been updated." });
    };


    const cansInWarehouse = inventoryState.totalStockCans - cansWithCustomers - inventoryState.damagedCans;

    return (
        <div className="space-y-8">
            <InventoryStats
                stats={{
                    totalStockCans: inventoryState.totalStockCans,
                    cansWithCustomers,
                    cansInWarehouse,
                    damagedCans: inventoryState.damagedCans,
                }}
                onSave={(data) => {
                    const newState = { ...inventoryState, totalStockCans: data.totalStockCans, damagedCans: data.damagedCans };
                    handleInventorySave(newState);
                }}
            />
            <div className="grid md:grid-cols-2 gap-8">
                <RefillHistory
                    history={refillHistory}
                    onSave={handleRefillSave}
                    onUpdate={handleRefillUpdate}
                />
                <OtherItems
                    items={{
                        dispensers: inventoryState.dispensers,
                        stands: inventoryState.stands,
                    }}
                    history={itemPurchaseHistory}
                    onSavePurchase={handleItemPurchaseSave}
                    onUpdatePurchase={handleItemPurchaseUpdate}
                />
            </div>
        </div>
    );
}
