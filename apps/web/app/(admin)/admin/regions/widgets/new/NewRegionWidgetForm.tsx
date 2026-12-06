"use client";

import { createRegionWidget } from "../actions";
import RegionWidgetForm from "../RegionWidgetForm";

export default function NewRegionWidgetForm() {
  return (
    <RegionWidgetForm
      initial={{ title: "", tokenName: "", content: "" }}
      submitLabel="CREATE WIDGET"
      action={createRegionWidget}
    />
  );
}
