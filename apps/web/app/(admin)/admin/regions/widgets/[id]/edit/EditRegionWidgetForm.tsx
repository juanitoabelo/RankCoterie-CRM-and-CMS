"use client";

import { updateRegionWidget } from "../../actions";
import RegionWidgetForm from "../../RegionWidgetForm";

export default function EditRegionWidgetForm({
  widget,
}: {
  widget: { id: string; title: string; tokenName: string; content: string };
}) {
  return (
    <RegionWidgetForm
      initial={{ title: widget.title, tokenName: widget.tokenName, content: widget.content }}
      submitLabel="SAVE WIDGET"
      action={(formData) => updateRegionWidget(widget.id, formData)}
    />
  );
}
