import { getAltIntroMinWords } from "@/lib/admin/general-settings";
import { getGeoCategoryFormOptions, getGeoCategoryAuthorOptions } from "../actions";
import NewGeoCategoryForm from "./NewGeoCategoryForm";

export default async function NewGeoCategoryPage() {
  const [{ sections, states, cityRegions, regionWidgets }, { actor, users }, altIntroMinWords] =
    await Promise.all([
      getGeoCategoryFormOptions(),
      getGeoCategoryAuthorOptions(),
      getAltIntroMinWords(),
    ]);
  return (
    <NewGeoCategoryForm
      sections={sections}
      states={states}
      cityRegions={cityRegions}
      altIntroMinWords={altIntroMinWords}
      regionWidgets={regionWidgets}
      users={users}
      currentUserId={actor.id}
    />
  );
}
