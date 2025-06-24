
"use client";

import { useState, useEffect, useCallback } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { getAreas, saveCustomer } from "@/lib/storage";
import { type Customer } from "@/components/customers/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const signupFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  phone: z.string().min(10, "Please enter a valid phone number."),
  area: z.string().min(1, "Please select your area."),
  address: z.string().optional(),
});

type SignupFormValues = z.infer<typeof signupFormSchema>;

export function SignupForm() {
    const { toast } = useToast();
    const [areas, setAreas] = useState<string[]>([]);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const refreshAreas = useCallback(async () => {
        try {
            const fetchedAreas = await getAreas();
            setAreas(fetchedAreas);
        } catch (error) {
            toast({ title: "Error", description: "Could not fetch areas.", variant: "destructive" });
        }
    }, [toast]);

    useEffect(() => {
        refreshAreas();
    }, [refreshAreas]);

    const form = useForm<SignupFormValues>({
        resolver: zodResolver(signupFormSchema),
        defaultValues: {
            name: "",
            phone: "",
            area: "",
            address: "",
        },
    });

    async function onSubmit(values: SignupFormValues) {
        const newCustomer: Customer = {
            id: `CUST_NEW_${Date.now()}`,
            name: values.name,
            phone: values.phone,
            area: values.area,
            address: values.address || undefined,
            pricePerCan: 30, // Default price, admin can change
            active: false, // Admin must approve
        };

        try {
            await saveCustomer(newCustomer);
            setIsSubmitted(true);
        } catch (error) {
            toast({
                title: "Submission Failed",
                description: "There was a problem creating your account. Please try again.",
                variant: "destructive",
            });
        }
    }

    if (isSubmitted) {
        return (
            <Card>
                <CardContent className="p-6 text-center">
                    <h3 className="text-2xl font-semibold text-primary">Thank You!</h3>
                    <p className="mt-2 text-muted-foreground">Your request has been submitted. We will review your information and activate your account shortly.</p>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card>
            <CardContent className="p-6">
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Full Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., John Doe" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="phone"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Phone Number</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., 9876543210" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="area"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Area</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select your delivery area" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {areas.map(area => <SelectItem key={area} value={area}>{area}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="address"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Address (Optional)</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="e.g., #123, 4th Main, 5th Cross" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                            {form.formState.isSubmitting ? "Submitting..." : "Create Account"}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
