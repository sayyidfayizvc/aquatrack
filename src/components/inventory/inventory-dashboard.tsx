
"use client";

import { useState, useEffect, useCallback } from "react";
import { 
    InventoryState, 
    ItemPurchase,
    getStoredInventoryState, 
    saveInventoryState, 
    getStoredItemPurchaseHistory,
    saveItemPurchaseHistory,
    calculateCansWithCustomers 
} from "@/lib/inventory";
import { InventoryStats } from "./inventory-stats";
import { ItemPurchases } from "./other-items";
import { useToast } from "@/hooks/use-toast";

export function InventoryDashboard() {
    const [inventoryState, setInventoryState] = useState<InventoryState>({ totalStockCans: 0, damagedCans: 0, dispensers: 0, stands: 0 });
    const [itemPurchaseHistory, setItemPurchaseHistory] = useState<ItemPurchase[]>([]);
    const [cansWithCustomers, setCansWithCustomers] = useState(0);
    const { toast } = useToast();

    const refreshData = useCallback(() => {
        setInventoryState(getStoredInventoryState());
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

    const handlePurchaseSave = (newPurchase: ItemPurchase) => {
        const newHistory = [...itemPurchaseHistory, newPurchase];
        saveItemPurchaseHistory(newHistory);
        
        let newInventoryState: InventoryState = { ...inventoryState };
        if (newPurchase.itemType === 'can') {
            newInventoryState.totalStockCans += newPurchase.quantity;
        } else if (newPurchase.itemType === 'dispenser') {
            newInventoryState.dispensers += newPurchase.quantity;
        } else if (newPurchase.itemType === 'stand') {
            newInventoryState.stands += newPurchase.quantity;
        }
        saveInventoryState(newInventoryState);

        refreshData();
        toast({ title: "Purchase Added", description: `New ${newPurchase.itemType} purchase has been logged.` });
    };

    const handlePurchaseUpdate = (updatedPurchase: ItemPurchase) => {
        const originalPurchase = itemPurchaseHistory.find(p => p.id === updatedPurchase.id);
        if (!originalPurchase) return;

        let newInventoryState = { ...inventoryState };

        const quantityDifference = updatedPurchase.quantity - originalPurchase.quantity;

        // If item type is the same
        if (originalPurchase.itemType === updatedPurchase.itemType) {
            if (updatedPurchase.itemType === 'can') {
                newInventoryState.totalStockCans += quantityDifference;
            } else if (updatedPurchase.itemType === 'dispenser') {
                newInventoryState.dispensers += quantityDifference;
            } else if (updatedPurchase.itemType === 'stand') {
                newInventoryState.stands += quantityDifference;
            }
        } else { // If item type changed
            // Revert old
            if (originalPurchase.itemType === 'can') {
                newInventoryState.totalStockCans -= originalPurchase.quantity;
            } else if (originalPurchase.itemType === 'dispenser') {
                newInventoryState.dispensers -= originalPurchase.quantity;
            } else if (originalPurchase.itemType === 'stand') {
                newInventoryState.stands -= originalPurchase.quantity;
            }
            // Apply new
            if (updatedPurchase.itemType === 'can') {
                newInventoryState.totalStockCans += updatedPurchase.quantity;
            } else if (updatedPurchase.itemType === 'dispenser') {
                newInventoryState.dispensers += updatedPurchase.quantity;
            } else if (updatedPurchase.itemType === 'stand') {
                newInventoryState.stands += updatedPurchase.quantity;
            }
        }
        
        saveInventoryState(newInventoryState);
        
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
            <div className="grid grid-cols-1 gap-8">
                <ItemPurchases
                    items={{
                        dispensers: inventoryState.dispensers,
                        stands: inventoryState.stands,
                    }}
                    history={itemPurchaseHistory}
                    onSavePurchase={handlePurchaseSave}
                    onUpdatePurchase={handlePurchaseUpdate}
                />
            </div>
        </div>
    );
}
