/** Files that were shared, newest last. The picker always offers `picked`. */
export const files = { shared: [] as { name: string; text: string }[], picked: '' };

export const shareTextFile = async (name: string, _: string, text: string) =>
  void files.shared.push({ name, text });

export const pickTextFile = async () => files.picked;
