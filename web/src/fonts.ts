import cinzel from "../../assets/fonts/CinzelDecorative.ttf?url";
import dancing from "../../assets/fonts/DancingScript.ttf?url";
import vibes from "../../assets/fonts/GreatVibes.ttf?url";
import lobster from "../../assets/fonts/Lobster.ttf?url";
import noto from "../../assets/fonts/NotoSerif.ttf?url";
import pacifico from "../../assets/fonts/Pacifico.ttf?url";
import italic from "../../assets/fonts/PlayfairDisplay-Italic.ttf?url";
import playfair from "../../assets/fonts/PlayfairDisplay.ttf?url";

const files: Record<string, string> = {
  "Great Vibes": vibes, "Playfair Display": playfair, "Playfair Display Italic": italic, "Noto Serif": noto,
  "Pacifico": pacifico, "Dancing Script": dancing, "Cinzel Decorative": cinzel, "Lobster": lobster,
};
const loading = new Map<string, Promise<unknown>>();

function load(family: string): Promise<unknown> {
  const url = files[family];
  let started = loading.get(family);
  if (!started && url) {
    const face = new FontFace(family, `url("${url}")`, { display: "swap" });
    document.fonts.add(face);
    started = face.load();
    loading.set(family, started);
  }
  return started ?? Promise.resolve();
}

/** Everything a card in this script face draws with. */
export const cardFonts = (script: string) => Promise.all([script, "Playfair Display", "Playfair Display Italic", "Noto Serif"].map(load));
export const pageFonts = () => Promise.all(["Great Vibes", "Playfair Display"].map(load));
