"use client";

import { useEffect, useState } from "react";

import { business } from "@/data/business";
import type { BusinessSettings } from "@/types";

const defaultSettings: BusinessSettings = {
  bank: {
    bankName: business.bank.bankName,
    accountName: business.bank.accountName,
    accountNumber: business.bank.accountNumber,
  },
  whatsapp: business.whatsapp,
  location: business.location,
  pickupInstructions: "",
  orderingEnabled: true,
};

export function useBusinessSettings() {
  const [settings, setSettings] =
    useState<BusinessSettings>(defaultSettings);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      try {
        const response = await fetch(
          "/api/business-settings",
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Unable to load business settings.");
        }

        const data = await response.json();

        if (active && data.settings) {
          setSettings({
            ...defaultSettings,
            ...data.settings,
            bank: {
              ...defaultSettings.bank,
              ...data.settings.bank,
            },
          });
        }
      } catch (error) {
        console.error("[Business Settings]", error);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSettings();

    return () => {
      active = false;
    };
  }, []);

  return { settings, loading };
}