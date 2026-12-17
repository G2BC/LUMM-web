import { parseScientificName } from "@/lib/scientific-name";

type ScientificNameProps = {
  name: string | null | undefined;
  className?: string;
};

/**
 * Renders a taxon name with genus and lower ranks in italics (<i>, the HTML element for
 * taxonomic designations) and connectors, qualifiers and authors in roman. Text content
 * equals `name`. Any `children` (e.g. injected by react-i18next <Trans>) are ignored.
 */
export function ScientificName({ name, className }: ScientificNameProps) {
  if (!name || !name.trim()) return null;

  return (
    <span className={className}>
      {parseScientificName(name).map((segment, index) =>
        segment.italic ? <i key={index}>{segment.text}</i> : segment.text
      )}
    </span>
  );
}
