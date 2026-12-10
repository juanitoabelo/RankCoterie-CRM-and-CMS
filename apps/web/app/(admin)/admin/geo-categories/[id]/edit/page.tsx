import { notFound } from "next/navigation";
import { getGeoCategory, getGeoCategoryFormOptions, getGeoCategoryAuthorOptions } from "../../actions";
import { listGeoCategoryTemplates } from "../../../geo-category-template/actions";
import { getGeoCategoryTemplateAssignment } from "@/modules/geo-category-template";
import { getAltIntroMinWords } from "@/lib/admin/general-settings";
import EditGeoCategoryForm from "./GeoCategoryEditForm";

export const revalidate = 0;

export default async function EditGeoCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [category, options, geoTemplates, assignment, altIntroMinWords, { actor, users }] =
    await Promise.all([
      getGeoCategory(id),
      getGeoCategoryFormOptions(id),
      listGeoCategoryTemplates(),
      getGeoCategoryTemplateAssignment(id),
      getAltIntroMinWords(),
      getGeoCategoryAuthorOptions(),
    ]);
  if (!category) return notFound();

  return (
    <EditGeoCategoryForm
      category={category}
      sections={options.sections}
      states={options.states}
      cityRegions={options.cityRegions}
      geoTemplates={geoTemplates}
      assignedTemplateId={assignment?.geoCategoryTemplateId ?? null}
      altIntroMinWords={altIntroMinWords}
      regionWidgets={options.regionWidgets}
      users={users}
      currentUserId={actor.id}
    />
  );
}
