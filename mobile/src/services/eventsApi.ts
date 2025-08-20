// mobile/src/services/eventsApi.ts
import { API_BASE_URL } from '../config';
import type { UFCEvent } from '../types';

interface EventsApiParams {
  status?: 'upcoming' | 'completed';
  limit?: number;
  offset?: number;
}

class EventsApi {
  private baseUrl = `${API_BASE_URL}/api/events`;

  // Get all events
  async getEvents(params?: EventsApiParams): Promise<UFCEvent[]> {
    try {
      const queryParams = new URLSearchParams();
      
      if (params?.status) {
        // Map frontend status to backend expectations
        if (params.status === 'upcoming') {
          queryParams.append('isCompleted', 'false');
        } else if (params.status === 'completed') {
          queryParams.append('isCompleted', 'true');
        }
      }
      
      if (params?.limit) {
        queryParams.append('limit', params.limit.toString());
      }
      
      if (params?.offset) {
        queryParams.append('offset', params.offset.toString());
      }

      const url = `${this.baseUrl}${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch events: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching events:', error);
      throw error;
    }
  }

  // Get a single event by ID
  async getEventById(eventId: string): Promise<UFCEvent> {
    try {
      const response = await fetch(`${this.baseUrl}/${eventId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch event: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching event:', error);
      throw error;
    }
  }

  // Get upcoming events
  async getUpcomingEvents(): Promise<UFCEvent[]> {
    return this.getEvents({ status: 'upcoming' });
  }

  // Get completed events
  async getCompletedEvents(): Promise<UFCEvent[]> {
    return this.getEvents({ status: 'completed' });
  }

  // Get events with user predictions
  async getEventsWithUserPredictions(userId: string): Promise<UFCEvent[]> {
    try {
      const response = await fetch(`${this.baseUrl}/with-predictions/${userId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch events with predictions: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching events with predictions:', error);
      throw error;
    }
  }

  // Search events by name or location
  async searchEvents(query: string): Promise<UFCEvent[]> {
    try {
      const response = await fetch(`${this.baseUrl}/search?q=${encodeURIComponent(query)}`);
      
      if (!response.ok) {
        throw new Error(`Failed to search events: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error searching events:', error);
      throw error;
    }
  }

  // Get next upcoming event
  async getNextEvent(): Promise<UFCEvent | null> {
    try {
      const events = await this.getUpcomingEvents();
      return events.length > 0 ? events[0] : null;
    } catch (error) {
      console.error('Error fetching next event:', error);
      return null;
    }
  }
}

export const eventsApi = new EventsApi();