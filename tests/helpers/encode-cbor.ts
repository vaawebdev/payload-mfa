export type CborValue = number | string | Buffer | Map<number | string, CborValue>

const encodeHead = (type: number, size: number) => {
  if (size < 24) return Buffer.from([(type << 5) | size])
  if (size < 256) return Buffer.from([(type << 5) | 24, size])
  return Buffer.from([(type << 5) | 25, size >> 8, size & 255])
}

export const encodeCbor = (value: CborValue): Buffer => {
  if (typeof value === 'number') {
    return value >= 0 ? encodeHead(0, value) : encodeHead(1, -1 - value)
  }
  if (typeof value === 'string') {
    return Buffer.concat([encodeHead(3, Buffer.byteLength(value)), Buffer.from(value)])
  }
  if (Buffer.isBuffer(value)) return Buffer.concat([encodeHead(2, value.length), value])

  const entries = [...value].flatMap(([key, item]) => [encodeCbor(key), encodeCbor(item)])
  return Buffer.concat([encodeHead(5, value.size), ...entries])
}
