import { ChangeDetectorRef, Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

interface QcmRequest {
  topic: string;
  numberOfQuestions: number;
  numberOfSuggestionsPerQuestion: number;
}

interface QcmAnswer {
  label: string;
  isValid: boolean;
}

interface QcmQuestion {
  label: string;
  responseDtos: QcmAnswer[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrls: ['./app.scss']
})
export class App {
  title = 'QCM Generator';

  // Form model
  qcmRequest: QcmRequest = {
    topic: '',
    numberOfQuestions: 10,
    numberOfSuggestionsPerQuestion: 5
  };

  // Response data
  qcmResponse: QcmQuestion[] | null = null;
  selectedAnswers: number[] = [];
  score: number | null = null;
  hasSubmitted = false;
  currentIndex = 0;

  // Loading and error states
  isLoading = false;
  errorMessage = '';

  constructor(private http: HttpClient, private cdr: ChangeDetectorRef) {}

  onSubmit(): void {
    // Validation
    if (!this.qcmRequest.topic.trim()) {
      this.errorMessage = 'Please enter a topic';
      return;
    }

    if (this.qcmRequest.numberOfQuestions < 1 || this.qcmRequest.numberOfQuestions > 50) {
      this.errorMessage = 'Number of questions must be between 1 and 50';
      return;
    }

    if (this.qcmRequest.numberOfSuggestionsPerQuestion < 2 || this.qcmRequest.numberOfSuggestionsPerQuestion > 10) {
      this.errorMessage = 'Number of suggestions must be between 2 and 10';
      return;
    }

    // Reset states
    this.errorMessage = '';
    this.qcmResponse = null;
    this.selectedAnswers = [];
    this.score = null;
    this.hasSubmitted = false;
    this.isLoading = true;

    // Make API call
    this.http.post<QcmQuestion[]>('http://localhost:8080/generate-qcm', this.qcmRequest)
      .subscribe({
        next: (response) => {
          this.qcmResponse = response;
          this.selectedAnswers = new Array(response.length).fill(-1);
          this.score = null;
          this.hasSubmitted = false;
          this.currentIndex = 0;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error generating QCM:', error);
          this.errorMessage = error.error?.message || 'Failed to generate QCM. Please try again.';
          this.isLoading = false;
          this.cdr.detectChanges();
        }
      });
  }

  resetForm(): void {
    this.qcmRequest = {
      topic: '',
      numberOfQuestions: 10,
      numberOfSuggestionsPerQuestion: 5
    };
    this.qcmResponse = null;
    this.errorMessage = '';
    this.selectedAnswers = [];
    this.score = null;
    this.hasSubmitted = false;
    this.currentIndex = 0;
  }

  getLetter(index: number): string {
    return String.fromCharCode(65 + index); // A, B, C, D, etc.
  }

  selectAnswer(questionIndex: number, answerIndex: number): void {
    this.selectedAnswers[questionIndex] = answerIndex;
  }

  submitAnswers(): void {
    if (!this.qcmResponse) return;
    let points = 0;
    this.qcmResponse.forEach((question, qIndex) => {
      const selected = this.selectedAnswers[qIndex];
      if (selected >= 0 && question.responseDtos[selected]?.isValid) {
        points += 1;
      }
    });
    this.score = points;
    this.hasSubmitted = true;
  }

  nextQuestion(): void {
    if (!this.qcmResponse) return;
    this.currentIndex = Math.min(this.currentIndex + 1, this.qcmResponse.length - 1);
  }

  prevQuestion(): void {
    this.currentIndex = Math.max(this.currentIndex - 1, 0);
  }

}
