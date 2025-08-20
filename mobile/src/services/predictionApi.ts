// mobile/src/services/predictionsApi.ts
import { API_BASE_URL } from '../config';
import type { 
  Prediction, 
  CreatePredictionRequest, 
  UpdatePredictionRequest,
  FightPredictionsResponse,
  EventPredictionSummary,
  GlobalLeaderboardResponse,
  UserStats
} from '../types';

class PredictionsApi {
  private baseUrl = `${API_BASE_URL}/api/predictions`;

  // Get all predictions for a user
  async getUserPredictions(userId: string): Promise<Prediction[]> {
    try {
      const response = await fetch(`${this.baseUrl}/user/${userId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch predictions: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching user predictions:', error);
      throw error;
    }
  }

  // Get predictions for a specific fight
  async getFightPredictions(fightId: string): Promise<FightPredictionsResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/fight/${fightId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch fight predictions: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching fight predictions:', error);
      throw error;
    }
  }

  // Get predictions summary for an event
  async getEventPredictions(eventId: string): Promise<EventPredictionSummary> {
    try {
      const response = await fetch(`${this.baseUrl}/event/${eventId}`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch event predictions: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching event predictions:', error);
      throw error;
    }
  }

  // Create a new prediction
  async createPrediction(data: CreatePredictionRequest): Promise<Prediction> {
    try {
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create prediction');
      }
      
      return response.json();
    } catch (error) {
      console.error('Error creating prediction:', error);
      throw error;
    }
  }

  // Update an existing prediction
  async updatePrediction(
    predictionId: string, 
    data: UpdatePredictionRequest
  ): Promise<Prediction> {
    try {
      const response = await fetch(`${this.baseUrl}/${predictionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update prediction');
      }
      
      return response.json();
    } catch (error) {
      console.error('Error updating prediction:', error);
      throw error;
    }
  }

  // Delete a prediction
  async deletePrediction(predictionId: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/${predictionId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete prediction: ${response.status}`);
      }
    } catch (error) {
      console.error('Error deleting prediction:', error);
      throw error;
    }
  }

  // Get user statistics
  async getUserStats(userId: string): Promise<UserStats> {
    try {
      const response = await fetch(`${API_BASE_URL}/users/${userId}/stats`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch user stats: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching user stats:', error);
      throw error;
    }
  }

  // Get global leaderboard
  async getGlobalLeaderboard(params?: {
    limit?: number;
    offset?: number;
  }): Promise<GlobalLeaderboardResponse> {
    try {
      const queryParams = new URLSearchParams();
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.offset) queryParams.append('offset', params.offset.toString());
      
      const url = `${API_BASE_URL}/leaderboard/global${
        queryParams.toString() ? `?${queryParams.toString()}` : ''
      }`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch leaderboard: ${response.status}`);
      }
      
      return response.json();
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      throw error;
    }
  }

  // Batch create predictions for multiple fights
  async createBatchPredictions(
    predictions: CreatePredictionRequest[]
  ): Promise<Prediction[]> {
    try {
      const response = await fetch(`${this.baseUrl}/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ predictions }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create batch predictions');
      }
      
      return response.json();
    } catch (error) {
      console.error('Error creating batch predictions:', error);
      throw error;
    }
  }

  // Check if user can still predict for a fight
  async canPredict(fightId: string, userId: string): Promise<boolean> {
    try {
      const response = await fetch(
        `${this.baseUrl}/can-predict/${fightId}?userId=${userId}`
      );
      
      if (!response.ok) {
        throw new Error(`Failed to check prediction eligibility: ${response.status}`);
      }
      
      const result = await response.json();
      return result.canPredict;
    } catch (error) {
      console.error('Error checking prediction eligibility:', error);
      return false;
    }
  }
}

export const predictionsApi = new PredictionsApi();