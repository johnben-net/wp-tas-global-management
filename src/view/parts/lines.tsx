// Some lines of text. A line without spaces, such as a list of routes, can continue below after each "/".

/** This part adds nothing to the text. Thus, a person can copy it and use it in different software. */
function Line({ text }: { readonly text: string }) {
  const end = text.indexOf('/') + 1;
  if (end === 0) return text;
  return (
    <>
      {text.slice(0, end)}
      <wbr />
      <Line text={text.slice(end)} />
    </>
  );
}

export function Lines({ lines }: { readonly lines: readonly string[] }) {
  return lines.map((line) => (
    <div key={line}>
      <Line text={line} />
    </div>
  ));
}
