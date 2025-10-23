import { NewsArticle } from "../types/News";

const API_KEY = 'pub_5714b6f10bf145e8937a65bbf1f2c6d3'; 
const BASE_URL = 'https://newsdata.io/api/1/news';

export const getNews = async (
  category: string = 'environment'
): Promise<{ articles: NewsArticle[]; categories: string[] }> => {
  try {
    const url = `${BASE_URL}?apikey=${API_KEY}&category=${category}&language=en&country=us`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    console.log('Full API response:', JSON.stringify(data, null, 2));

    const moods: NewsArticle['mood'][] = ['happy', 'sad', 'fear'];
    const FALLBACK_IMAGE = 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTM8tTOqEDcfyGgFnQkhfkZgKJuv8i5E9iGTg&s';

    
    const rawArticles = Array.isArray(data.results) ? data.results : [];

    const articles: NewsArticle[] = rawArticles.map((a: any, idx: number) => {
     
      let imageUrl = FALLBACK_IMAGE;
      if (typeof a.image_url === 'string' && a.image_url.trim() !== '') {
        imageUrl = a.image_url.trim();
      }

      return {
        title: typeof a.title === 'string' ? a.title : 'Untitled',
        description: typeof a.description === 'string' ? a.description : '',
        url: typeof a.link === 'string' ? a.link : '',
        source: typeof a.source_id === 'string' ? a.source_id : 'Unknown',
        publishedAt: typeof a.pubDate === 'string' ? a.pubDate : new Date().toISOString(),
        imageUrl,
        category,
        mood: moods[idx % moods.length],
      };
    });

    return { articles, categories: [category] };
  } catch (error: any) {
    console.error('❌ Failed to fetch news:', error.message);
    return { articles: [], categories: [] };
  }
};


