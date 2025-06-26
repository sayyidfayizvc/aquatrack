
"use client"

import { useState, useEffect, useCallback, useMemo } from "react";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader } from "@/components/ui/loader";
import { getColumns } from "@/components/users/columns";
import { DataTable } from "@/components/users/data-table";
import { UserForm } from "@/components/users/user-form";
import { type UserData } from "@/components/users/schema";
import { getUsers, saveUser, deleteUser } from "@/lib/storage";

export default function UsersPage() {
    const [users, setUsers] = useState<UserData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isFormDialogOpen, setIsFormDialogOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<UserData | undefined>();
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<UserData | undefined>();
    const { toast } = useToast();

    const refreshUsers = useCallback(async () => {
        setIsLoading(true);
        try {
            const userData = await getUsers();
            setUsers(userData);
        } catch (error) {
            toast({
                title: "Error",
                description: "Could not fetch user data. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        refreshUsers();
    }, [refreshUsers]);

    const handleOpenForm = (user?: UserData) => {
        setEditingUser(user);
        setIsFormDialogOpen(true);
    };

    const handleCloseForm = () => {
        setEditingUser(undefined);
        setIsFormDialogOpen(false);
    };

    const handleSaveUser = async (userData: UserData, password?: string) => {
        handleCloseForm();
        try {
            // Note: This only saves to the Firestore database.
            // A backend function is required to create/update the Firebase Auth user.
            if (password) {
                 toast({
                    title: "Backend Action Required",
                    description: "Password management requires a secure backend. The user's database record was saved, but their login password was not set.",
                    variant: "default",
                });
            }

            await saveUser(userData);
            await refreshUsers();
            toast({
                title: userData.id.startsWith('USER_NEW') ? "User Created" : "User Updated",
                description: `User "${userData.name}" has been saved.`,
            });
        } catch (error) {
            toast({
                title: "Save Failed",
                description: "Could not save user data.",
                variant: "destructive",
            });
        }
    };
    
    const handleToggleStatus = async (user: UserData) => {
        const updatedUser = { ...user, active: !user.active };
        try {
            await saveUser(updatedUser);
            await refreshUsers();
            toast({
                title: "Status Updated",
                description: `User "${user.name}" is now ${updatedUser.active ? 'active' : 'inactive'}.`
            });
        } catch (error) {
             toast({
                title: "Update Failed",
                description: "Could not update user status.",
                variant: "destructive",
            });
        }
    }

    const handleDelete = (user: UserData) => {
        setUserToDelete(user);
        setIsDeleteDialogOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!userToDelete) return;
        setIsDeleteDialogOpen(false);

        try {
            // Note: This only deletes from Firestore.
            // A backend function is required to delete the Firebase Auth user.
            await deleteUser(userToDelete.id);
            await refreshUsers();
            toast({
                title: "User Record Deleted",
                description: `User "${userToDelete.name}" has been deleted from the database.`,
            });
        } catch (error) {
            toast({
                title: "Delete Failed",
                description: "Could not delete user.",
                variant: "destructive",
            });
        } finally {
            setUserToDelete(undefined);
        }
    };
    
    const columns = useMemo(() => getColumns({
        onEdit: handleOpenForm,
        onDelete: handleDelete,
        onToggleStatus: handleToggleStatus
    }), [handleToggleStatus, handleDelete]);

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-6xl mx-auto">
                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
                        <p className="text-muted-foreground">Add, edit, and manage user roles and access.</p>
                    </div>
                    <Button onClick={() => handleOpenForm()} className="w-full md:w-auto">
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add User
                    </Button>
                </div>

                {isLoading ? <Loader /> : <DataTable columns={columns} data={users} />}
            </div>
            
            <Dialog open={isFormDialogOpen} onOpenChange={setIsFormDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingUser ? 'Edit User' : 'Add New User'}</DialogTitle>
                        <DialogDescription>
                            Fill in the user's details. Login credentials must be managed separately.
                        </DialogDescription>
                    </DialogHeader>
                    <UserForm 
                        initialData={editingUser}
                        onSave={handleSaveUser}
                        onCancel={handleCloseForm}
                    />
                </DialogContent>
            </Dialog>

            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will delete the user's record from the database. This does not delete their authentication account.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
