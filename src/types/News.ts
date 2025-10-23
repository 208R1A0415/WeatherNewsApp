export interface NewsArticle {
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt: string;
  imageUrl: string;  // always has a value
  category: string;
  mood: 'happy' | 'sad' | 'fear';
}