"use client";

import { useEffect, useState } from "react";
import { INSTITUTIONAL_INFO } from "@/lib/institutional-data";
import {
  fetchPlatformConfig,
  type PlatformConfig,
} from "@/lib/firebase/firestore-service";

let cachedConfigPromise: Promise<PlatformConfig | null> | null = null;

function getSharedPlatformConfig(): Promise<PlatformConfig | null> {
  if (!cachedConfigPromise) {
    cachedConfigPromise = fetchPlatformConfig();
  }
  return cachedConfigPromise;
}

type PlatformField = "location" | "support_phone" | "support_email" | "app_name";

const DEFAULTS: Record<PlatformField, string> = {
  location: INSTITUTIONAL_INFO.location,
  support_phone: INSTITUTIONAL_INFO.supportPhone,
  support_email: INSTITUTIONAL_INFO.supportEmail,
  app_name: "Avícola Campo Verde",
};

export function LivePlatformValue({
  field,
  fallback,
}: {
  field: PlatformField;
  fallback?: string;
}) {
  const [value, setValue] = useState(fallback || DEFAULTS[field]);

  useEffect(() => {
    let active = true;
    void getSharedPlatformConfig().then((cfg) => {
      if (active && cfg && cfg[field]) {
        setValue(cfg[field]);
      }
    });
    return () => {
      active = false;
    };
  }, [field]);

  return <>{value}</>;
}
