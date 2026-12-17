// A text that can continue on the next line only after a space. Usually, a browser also uses a hyphen.
import css from './words.module.css';

export function Words({ text }: { readonly text: string }) {
  return text.split(/(\s+)/).map((word, index) => (
    // The words are always in the same sequence, and one word can be there 2 times.
    // biome-ignore lint/suspicious/noArrayIndexKey: The position is the only identifier of a word.
    <span key={index} className={word.trim() === '' ? undefined : css.word}>
      {word}
    </span>
  ));
}
