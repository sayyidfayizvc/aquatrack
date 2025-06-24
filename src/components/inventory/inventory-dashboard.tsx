
"use client";

import { useState, useEffect, useCallback } from "react";
import { 
    ItemPurchase,
    RefillEntry,
    calculateCansWithCustomers 
} from "@/lib/inventory";
import { 
    type InventoryState,
    getInventoryState, 
    saveInventoryState, 
    getItemPurchases,
    saveItemPurchase,
    getRefillHistory,
    saveRefill
} from "@/lib/storage";
import { InventoryStats } from "./inventory-stats";
import { ItemPurchases } from "./other-items";
import { RefillHistory } from "./refill-history";
import { useToast } from "@/hooks/use-toast";
import { Loader } from "@/components/ui/loader";

export function InventoryDashboard() {
    const [isLoading, setIsLoading] = useState(true);
    const [inventoryState, setInventoryState] = useState<InventoryState>({ totalStockCans: 0, damagedCans: 0, dispensers: 0, stands: 0 });
    const [itemPurchaseHistory, setItemPurchaseHistory] = useState<ItemPurchase[]>([]);
    const [refillHistory, setRefillHistory] = useState<RefillEntry[]>([]);
    const [cansWithCustomers, setCansWithCustomers] = useState(0);
    const { toast } = useToast();

    const refreshData = useCallback(async () => {
        setIsLoading(true);
        try {
            const [state, purchases, refills, customersCount] = await Promise.all([
                getInventoryState(),
                getItemPurchases(),
                getRefillHistory(),
                calculateCansWithCustomers()
            ]);
            setInventoryState(state);
            setItemPurchaseHistory(purchases);
            setRefillHistory(refills);
            setCansWithCustomers(customersCount);
        } catch (error) {
             toast({ title: "Error", description: "Failed to load inventory data.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        refreshData();
    }, [refreshData]);

    const handleInventorySave = async (data: InventoryState) => {
        try {
            await saveInventoryState(data);
            await refreshData();
            toast({ title: "Inventory Updated", description: "Your inventory counts have been saved." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to update inventory.", variant: "destructive" });
        }
    };

    const handlePurchaseSave = async (newPurchase: ItemPurchase) => {
        try {
            await saveItemPurchase(newPurchase);
            
            let newInventoryState: InventoryState = { ...inventoryState };
            if (newPurchase.itemType === 'can') {
                newInventoryState.totalStockCans += newPurchase.quantity;
            } else if (newPurchase.itemType === 'dispenser') {
                newInventoryState.dispensers += newPurchase.quantity;
            } else if (newPurchase.itemType === 'stand') {
                newInventoryState.stands += newPurchase.quantity;
            }
            await saveInventoryState(newInventoryState);

            await refreshData();
            toast({ title: "Purchase Added", description: `New ${newPurchase.itemType} purchase has been logged.` });
        } catch (error) {
            toast({ title: "Error", description: "Failed to save purchase.", variant: "destructive" });
        }
    };

    const handlePurchaseUpdate = async (updatedPurchase: ItemPurchase) => {
        const originalPurchase = itemPurchaseHistory.find(p => p.id === updatedPurchase.id);
        if (!originalPurchase) return;

        try {
            let newInventoryState = { ...inventoryState };
            const quantityDifference = updatedPurchase.quantity - originalPurchase.quantity;

            if (originalPurchase.itemType === updatedPurchase.itemType) {
                if (updatedPurchase.itemType === 'can') newInventoryState.totalStockCans += quantityDifference;
                else if (updatedPurchase.itemType === 'dispenser') newInventoryState.dispensers += quantityDifference;
                else if (updatedPurchase.itemType === 'stand') newInventoryState.stands += quantityDifference;
            } else {
                if (originalPurchase.itemType === 'can') newInventoryState.totalStockCans -= originalPurchase.quantity;
                else if (originalPurchase.itemType === 'dispenser') newInventoryState.dispensers -= originalPurchase.quantity;
                else if (originalPurchase.itemType === 'stand') newInventoryState.stands -= originalPurchase.quantity;
                
                if (updatedPurchase.itemType === 'can') newInventoryState.totalStockCans += updatedPurchase.quantity;
                else if (updatedPurchase.itemType === 'dispenser') newInventoryState.dispensers += updatedPurchase.quantity;
                else if (updatedPurchase.itemType === 'stand') newInventoryState.stands += updatedPurchase.quantity;
            }
            
            await saveInventoryState(newInventoryState);
            await saveItemPurchase(updatedPurchase);
            
            await refreshData();
            toast({ title: "Purchase Updated", description: "Item purchase entry has been updated." });
        } catch (error) {
             toast({ title: "Error", description: "Failed to update purchase.", variant: "destructive" });
        }
    };
    
    const handleRefillSave = async (newRefill: RefillEntry) => {
         try {
            await saveRefill(newRefill);
            await refreshData();
            toast({ title: "Refill Logged", description: "New water refill entry has been saved." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to save refill.", variant: "destructive" });
        }
    };

    const handleRefillUpdate = async (updatedRefill: RefillEntry) => {
         try {
            await saveRefill(updatedRefill);
            await refreshData();
            toast({ title: "Refill Updated", description: "Refill entry has been updated." });
        } catch (error) {
            toast({ title: "Error", description: "Failed to update refill.", variant: "destructive" });
        }
    };

    const cansInWarehouse = inventoryState.totalStockCans - cansWithCustomers - inventoryState.damagedCans;

    if (isLoading) {
        return <div className="p-8"><Loader /></div>;
    }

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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <RefillHistory
                    history={refillHistory}
                    onSaveRefill={handleRefillSave}
                    onUpdateRefill={handleRefillUpdate}
                />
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
