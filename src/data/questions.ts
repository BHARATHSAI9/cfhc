// the questions section. each one opens to show its answer, in this order.
// keep answers short and friendly, and never put prices here: the "how much" answer
// is "just ask us", with buttons to message the box.
import { openHours } from './schedule';

export interface Question {
  question: string;
  answer: string;
  // an optional link under the answer
  link?: { text: string; href: string };
  // shows the whatsapp and instagram buttons under the answer
  askUs?: boolean;
}

export const questions: Question[] = [
  {
    question: 'How much does it cost?',
    answer: "Just ask us. Send a message on WhatsApp or Instagram and we'll walk you through the options.",
    askUs: true,
  },
  {
    question: "I've never done CrossFit. Is it for me?",
    answer: 'Yes. Every class has a coach, and every workout is scaled to where you are, from first timer to beast mode.',
  },
  {
    question: 'Is the first class really free?',
    answer: 'It is. Message us to book it, then just show up. No experience needed.',
  },
  {
    question: 'When can I come in?',
    answer: `The box is open ${openHours}. Sunday is rest day, so we're closed. Coached classes run through the day, with open gym in between.`,
    link: { text: 'See the class times', href: '#schedule' },
  },
  {
    question: 'Where are you?',
    answer: 'Inside International Tech Park Hyderabad (ITPH) in HITEC City, on the first floor of Block A, east wing.',
    link: { text: 'Get directions', href: 'https://share.google/ez5UWl0daaJvxQwB5' },
  },
  {
    question: 'Is it only CrossFit?',
    answer: "No. There's personal training, Hyrox prep, and open gym with regular gym equipment too.",
  },
  {
    question: 'What should I bring?',
    answer: 'Comfortable workout clothes, training shoes and a water bottle. We have the rest.',
  },
];
