import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Settings } from "lucide-react";
import { useSettings } from "@/contexts/settings-context";

interface SettingsDialogProps {
  children?: React.ReactNode;
}

export function SettingsDialog({ children }: SettingsDialogProps) {
  const [open, setOpen] = useState(false);
  const {
    currency,
    setCurrency,
    defaultApplicationStatus,
    setDefaultApplicationStatus,
    compactView,
    setCompactView,
    companySortBy,
    setCompanySortBy,
  } = useSettings();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="ghost" size="icon" data-testid="button-settings">
            <Settings className="h-5 w-5" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]" data-testid="dialog-settings">
        <DialogHeader>
          <DialogTitle>Settings</DialogTitle>
          <DialogDescription>
            Customize your TeachTracker experience
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Currency Settings */}
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-medium">Currency Display</h3>
              <p className="text-sm text-muted-foreground">
                Choose how pay ranges are displayed throughout the app
              </p>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="currency-select" className="text-base">
                Currency
              </Label>
              <Select
                value={currency}
                onValueChange={(value: "USD" | "IDR" | "CAD") => setCurrency(value)}
              >
                <SelectTrigger className="w-[180px]" data-testid="select-currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD" data-testid="currency-usd">
                    US Dollar ($)
                  </SelectItem>
                  <SelectItem value="IDR" data-testid="currency-idr">
                    Indonesian Rupiah (Rp)
                  </SelectItem>
                  <SelectItem value="CAD" data-testid="currency-cad">
                    Canadian Dollar (C$)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              Pay ranges will be converted from USD using current exchange rates
            </p>
          </div>

          <Separator />

          {/* Default Application Status */}
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-medium">Application Defaults</h3>
              <p className="text-sm text-muted-foreground">
                Set the default status for new applications
              </p>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="status-select" className="text-base">
                Default Status
              </Label>
              <Select
                value={defaultApplicationStatus}
                onValueChange={(value: "not_started" | "applied" | "interview" | "accepted" | "rejected") => 
                  setDefaultApplicationStatus(value)
                }
              >
                <SelectTrigger className="w-[180px]" data-testid="select-default-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not_started" data-testid="status-not-started">
                    Not Started
                  </SelectItem>
                  <SelectItem value="applied" data-testid="status-applied">
                    Applied
                  </SelectItem>
                  <SelectItem value="interview" data-testid="status-interview">
                    Interview
                  </SelectItem>
                  <SelectItem value="accepted" data-testid="status-accepted">
                    Accepted
                  </SelectItem>
                  <SelectItem value="rejected" data-testid="status-rejected">
                    Rejected
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          {/* View Preferences */}
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-medium">Display Preferences</h3>
              <p className="text-sm text-muted-foreground">
                Customize how information is displayed
              </p>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="compact-view" className="text-base">
                  Compact View
                </Label>
                <div className="text-sm text-muted-foreground">
                  Show more items in a condensed layout
                </div>
              </div>
              <Switch
                id="compact-view"
                checked={compactView}
                onCheckedChange={setCompactView}
                data-testid="switch-compact-view"
              />
            </div>
          </div>

          <Separator />

          {/* Company Sorting */}
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-medium">Company Sorting</h3>
              <p className="text-sm text-muted-foreground">
                Set the default sort order for companies
              </p>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="sort-select" className="text-base">
                Sort By
              </Label>
              <Select
                value={companySortBy}
                onValueChange={(value: "tier" | "pay-high" | "pay-low" | "market" | "alphabetical") => 
                  setCompanySortBy(value)
                }
              >
                <SelectTrigger className="w-[180px]" data-testid="select-sort-by">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tier" data-testid="sort-tier">
                    By Tier
                  </SelectItem>
                  <SelectItem value="pay-high" data-testid="sort-pay-high">
                    Pay (High to Low)
                  </SelectItem>
                  <SelectItem value="pay-low" data-testid="sort-pay-low">
                    Pay (Low to High)
                  </SelectItem>
                  <SelectItem value="market" data-testid="sort-market">
                    By Target Market
                  </SelectItem>
                  <SelectItem value="alphabetical" data-testid="sort-alphabetical">
                    Alphabetical
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}