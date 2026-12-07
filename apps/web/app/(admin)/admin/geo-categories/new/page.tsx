import { getAltIntroMinWords } from "@/lib/admin/general-settings";
import { getGeoCategoryFormOptions } from "../actions";
import NewGeoCategoryForm from "./NewGeoCategoryForm";

export default async function NewGeoCategoryPage() {
  const [{ sections, states, cityRegions, regionWidgets }, altIntroMinWords] = await Promise.all([
    getGeoCategoryFormOptions(),
    getAltIntroMinWords(),
  ]);
  return (
    <NewGeoCategoryForm
      sections={sections}
      states={states}
      cityRegions={cityRegions}
      altIntroMinWords={altIntroMinWords}
      regionWidgets={regionWidgets}
    />
  );
}
