import { notFound } from "next/navigation";
import { getRegion } from "../../actions";
import { getGlobalRegionWidgets } from "../../widgets/actions";
import RegionEditForm from "./RegionEditForm";
import { US_STATES } from "../../constants";

export const revalidate = 0;

type Params = { params: Promise<{ id: string }> };

export default async function EditRegionPage({ params }: Params) {
  const { id } = await params;
  const [region, globalWidgets] = await Promise.all([getRegion(id), getGlobalRegionWidgets()]);
  if (!region) notFound();

  const label = region.city
    ? `${region.state} - ${region.city}`
    : US_STATES[region.state] ?? region.state;

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/regions" className="hover:text-zinc-700">Regions</a> /{" "}
        <span className="text-zinc-700">{label}</span>
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-zinc-900">
        Region - {label} <span className="text-blue-600">ⓘ</span>
      </h1>

      <RegionEditForm region={region} globalWidgets={globalWidgets.map((w) => ({ id: w.id, title: w.title, tokenName: w.tokenName, content: w.content }))} />
    </div>
  );
}
