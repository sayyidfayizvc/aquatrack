
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

export default function WhatsappBotPage() {
    const { toast } = useToast();
    const [apiKey, setApiKey] = useState("");
    const [apiSecret, setApiSecret] = useState("");

    const handleSaveChanges = () => {
        toast({
            title: "Configuration Saved",
            description: "Your settings have been saved (this is a placeholder).",
        });
    };

    return (
        <div className="p-4 md:p-8">
            <div className="max-w-4xl mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">WhatsApp Bot Management</h1>
                    <p className="text-muted-foreground">Configure and manage your customer interaction bot.</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>API Configuration</CardTitle>
                        <CardDescription>
                            Enter your API credentials from a WhatsApp Business provider like Twilio or Meta. This is required for the bot to send and receive messages.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="api-key">API Key / Account SID</Label>
                            <Input id="api-key" placeholder="Enter your API Key or Account SID" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="api-secret">API Secret / Auth Token</Label>
                            <Input id="api-secret" type="password" placeholder="Enter your API Secret or Auth Token" value={apiSecret} onChange={(e) => setApiSecret(e.target.value)} />
                        </div>
                        <Button onClick={handleSaveChanges}>Save Credentials</Button>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Automated Features</CardTitle>
                        <CardDescription>
                            Enable or disable automated bot features. These require a valid API configuration to function.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="flex items-center justify-between space-x-4">
                            <div className="flex flex-col space-y-1">
                                <Label htmlFor="order-whatsapp">Order via WhatsApp</Label>
                                <span className="text-xs text-muted-foreground">Allow customers to place new orders by sending a message.</span>
                            </div>
                            <Switch id="order-whatsapp" />
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between space-x-4">
                            <div className="flex flex-col space-y-1">
                                <Label htmlFor="balance-inquiry">Balance Inquiry</Label>
                                <span className="text-xs text-muted-foreground">Let customers check their outstanding credit or GPay balance.</span>
                            </div>
                            <Switch id="balance-inquiry" />
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between space-x-4">
                            <div className="flex flex-col space-y-1">
                                <Label htmlFor="payment-reminders">Send Payment Reminders</Label>
                                <span className="text-xs text-muted-foreground">Automatically send reminders to customers with outstanding dues.</span>
                            </div>
                            <Switch id="payment-reminders" disabled />
                        </div>
                    </CardContent>
                </Card>

            </div>
        </div>
    );
}
