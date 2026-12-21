// Mirrors the backend DTOs
export interface CreatedLink {
  shortCode: string
  shortUrl: string
}

export interface LinkDetails {
  originalUrl: string
  shortCode: string
  /** ISO date and time without a time zone */
  createdAt: string
  expiresAt: string | null
  clickCount: number
}
