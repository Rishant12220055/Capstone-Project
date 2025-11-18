import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import './Interview.css';

interface InterviewQuestion {
  id: string;
  type: 'technical' | 'behavioral' | 'situational';
  question: string;
  expectedKeywords: string[];
  difficulty: string;
  category: string;
}

interface InterviewAnswer {
  questionId: string;
  transcript: string;
  duration: number;
  confidence: number;
  technicalScore: number;
  keywords: string[];
  timestamp: number;
}

interface Interview {
  id: number;
  candidateId: string;
  jobDescriptionId: number;
  status: string;
  questions: InterviewQuestion[];
  answers: InterviewAnswer[];
  overallScore: number;
  technicalScore: number;
  behavioralScore: number;
  confidenceScore: number;
}

const Interview: React.FC = () => {
  const { candidateId } = useParams<{ candidateId: string}>();
  const location = useLocation() as any;
  const navigate = useNavigate();

  const [interview, setInterview] = useState<Interview | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [recordingTime, setRecordingTime] = useState(0);
  const [hasCamera, setHasCamera] = useState(false);
  const [hasMicrophone, setHasMicrophone] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);

  // Speech recognition ref
  const recognitionRef = useRef<any>(null);
  
  // Text-to-speech state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const speechSynthesisRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    // Load available voices
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        console.log('Available voices:', voices.map(v => `${v.name} (${v.lang})`));
      }
    };

    // Voices may load asynchronously
    if (window.speechSynthesis) {
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  useEffect(() => {
    initializeInterview();
    requestMediaPermissions();
    initializeSpeechRecognition();

    return () => {
      stopMediaStream();
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) recognitionRef.current.stop();
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [candidateId]);

  // Speak question when it changes
  useEffect(() => {
    if (interview && voiceEnabled && !isRecording) {
      speakQuestion(currentQuestion.question);
    }
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [currentQuestionIndex, interview, voiceEnabled]);

  const speakQuestion = (text: string) => {
    if (!window.speechSynthesis || !voiceEnabled) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    
    // Function to set voice and speak
    const setVoiceAndSpeak = () => {
      const voices = window.speechSynthesis.getVoices();
      
      console.log('All available voices:', voices.map(v => v.name).join(', '));
      
      // Try to find Indian English voices first
      let selectedVoice = voices.find(voice => 
        voice.lang.includes('en-IN') || voice.lang.includes('hi-IN')
      );
      
      // Fallback: Try to find Microsoft Heera (Indian English female)
      if (!selectedVoice) {
        selectedVoice = voices.find(voice => 
          voice.name.toLowerCase().includes('heera') ||
          voice.name.toLowerCase().includes('india')
        );
      }
      
      // Fallback: Microsoft Hazel (British English female)
      if (!selectedVoice) {
        selectedVoice = voices.find(voice => 
          voice.name.toLowerCase().includes('hazel')
        );
      }
      
      // Fallback: Other Microsoft female voices
      if (!selectedVoice) {
        selectedVoice = voices.find(voice => 
          voice.name.toLowerCase().includes('susan') || 
          voice.name.toLowerCase().includes('zira')
        );
      }
      
      // Last resort: Any English female voice
      if (!selectedVoice) {
        selectedVoice = voices.find(voice => 
          voice.lang.startsWith('en') &&
          !voice.name.toLowerCase().includes('male') &&
          !voice.name.toLowerCase().includes('george') &&
          !voice.name.toLowerCase().includes('david')
        );
      }
      
      if (selectedVoice) {
        utterance.voice = selectedVoice;
        console.log('✓ Selected voice:', selectedVoice.name, selectedVoice.lang);
      } else {
        console.log('⚠ No suitable voice found, using default');
      }
      
      utterance.rate = 0.9; // Slightly slower for clarity
      utterance.pitch = 1.15; // Higher pitch for female voice
      utterance.volume = 1.0;
      utterance.lang = 'en-GB'; // British English
      
      utterance.onstart = () => {
        setIsSpeaking(true);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
      };

      utterance.onerror = (event) => {
        console.error('Speech synthesis error:', event);
        setIsSpeaking(false);
      };

      speechSynthesisRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    };
    
    // Ensure voices are loaded before setting voice
    if (window.speechSynthesis.getVoices().length === 0) {
      // Voices not loaded yet, wait for them
      window.speechSynthesis.onvoiceschanged = () => {
        setVoiceAndSpeak();
        window.speechSynthesis.onvoiceschanged = null;
      };
      // Trigger voice loading
      window.speechSynthesis.getVoices();
    } else {
      // Voices already loaded
      setVoiceAndSpeak();
    }
  };

  const toggleVoice = () => {
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    setVoiceEnabled(!voiceEnabled);
  };

  const repeatQuestion = () => {
    if (currentQuestion) {
      speakQuestion(currentQuestion.question);
    }
  };

  const initializeInterview = async () => {
    try {
      const passedInterviewId = location?.state?.interviewId as number | undefined;
      if (passedInterviewId) {
        const interviewData = await window.electronAPI.interview.getById(passedInterviewId);
        setInterview(interviewData);
        
        // If interview is in-progress, resume from the next unanswered question
        if (interviewData.status === 'in-progress' && interviewData.answers) {
          const answeredCount = interviewData.answers.filter((a: any) => a.answer && a.answer.trim() !== '').length;
          console.log(`Interview in-progress: ${answeredCount} questions answered, resuming at question ${answeredCount + 1}`);
          setCurrentQuestionIndex(answeredCount);
        }
        
        if (interviewData.status === 'scheduled') {
          await window.electronAPI.interview.start(passedInterviewId);
        }
        return;
      }

      // Fallback: try to find an existing interview for this candidate (if route uses candidateId same as candidate record)
      if (candidateId) {
        const interviews = await window.electronAPI.interview.getByCandidate(candidateId);
        if (interviews && interviews.length > 0) {
          const latest = interviews[0];
          setInterview(latest);
          
          // If interview is in-progress, resume from the next unanswered question
          if (latest.status === 'in-progress' && latest.answers) {
            const answeredCount = latest.answers.filter((a: any) => a.answer && a.answer.trim() !== '').length;
            console.log(`Interview in-progress: ${answeredCount} questions answered, resuming at question ${answeredCount + 1}`);
            setCurrentQuestionIndex(answeredCount);
          }
          
          if (latest.status === 'scheduled') {
            await window.electronAPI.interview.start(latest.id);
          }
          return;
        }
      }

      // If nothing found, show a helpful message
      console.warn('No interviewId provided and no existing interviews found.');
    } catch (error) {
      console.error('Failed to initialize interview:', error);
    }
  };

  const requestMediaPermissions = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        },
      });

      streamRef.current = stream;
      setHasCamera(true);
      setHasMicrophone(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error: any) {
      console.error('Media permission error:', error);
      setCameraError(error.message || 'Failed to access camera/microphone');
      setHasCamera(false);
      setHasMicrophone(false);
    }
  };

  const initializeSpeechRecognition = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' ';
          } else {
            interimTranscript += transcript;
          }
        }

        setTranscript((prev) => prev + finalTranscript);
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
      };

      recognitionRef.current = recognition;
    }
  };

  const startRecording = () => {
    if (!streamRef.current || !interview) return;

    // Stop voice assistant when recording starts
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    try {
      const mediaRecorder = new MediaRecorder(streamRef.current, {
        mimeType: 'video/webm;codecs=vp9',
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(100);
      mediaRecorderRef.current = mediaRecorder;

      setIsRecording(true);
      setTranscript('');
      startTimeRef.current = Date.now();
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime((Date.now() - startTimeRef.current) / 1000);
      }, 100);

      // Start speech recognition
      if (recognitionRef.current) {
        recognitionRef.current.start();
      }
    } catch (error) {
      console.error('Failed to start recording:', error);
    }
  };

  const pauseRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      if (isPaused) {
        mediaRecorderRef.current.resume();
        if (recognitionRef.current) recognitionRef.current.start();
        setIsPaused(false);
      } else {
        mediaRecorderRef.current.pause();
        if (recognitionRef.current) recognitionRef.current.stop();
        setIsPaused(true);
      }
    }
  };

  const stopRecording = async () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      // Save the answer
      await saveAnswer();

      // Move to next question
      if (currentQuestionIndex < interview!.questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
        setRecordingTime(0);
        recordedChunksRef.current = [];
      } else {
        // Complete the interview
        await completeInterview();
      }
    }
  };

  const saveAnswer = async () => {
    if (!interview) return;

    const currentQuestion = interview.questions[currentQuestionIndex];
    const duration = recordingTime;

    // Analyze the transcript
    const analysis = await window.electronAPI.interview.analyzeTranscript(
      transcript,
      currentQuestion,
      duration
    );

    const answer: InterviewAnswer = {
      questionId: currentQuestion.id,
      transcript: analysis.transcript,
      duration: analysis.duration,
      confidence: analysis.confidence,
      technicalScore: analysis.technicalScore,
      keywords: analysis.keywords,
      timestamp: Date.now(),
    };

    await window.electronAPI.interview.saveAnswer(interview.id, answer);
  };

  const completeInterview = async () => {
    if (!interview) return;

    await window.electronAPI.interview.complete(interview.id);
    navigate('/candidate/dashboard');
  };

  const stopMediaStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (!interview) {
    return (
      <div className="interview-page">
        <div className="loading">Loading interview...</div>
      </div>
    );
  }

  const currentQuestion = interview.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / interview.questions.length) * 100;

  return (
    <div className="interview-page">
      <div className="interview-header">
        <h1>🎥 Video Interview</h1>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
        <p className="progress-text">
          Question {currentQuestionIndex + 1} of {interview.questions.length}
        </p>
      </div>

      <div className="interview-content">
        <div className="video-section">
          <div className="video-container">
            {hasCamera ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                className="video-feed"
              />
            ) : (
              <div className="video-placeholder">
                <p>{cameraError || 'Camera not available'}</p>
                <p style={{ fontSize: '0.875rem', opacity: 0.7 }}>
                  The interview will continue with audio only
                </p>
              </div>
            )}
            
            {isRecording && (
              <div className="recording-indicator">
                <div className="recording-dot"></div>
                <span>Recording</span>
              </div>
            )}
          </div>

          <div className="recording-controls">
            {!isRecording ? (
              <button
                className="btn btn-primary btn-large"
                onClick={startRecording}
                disabled={!hasMicrophone}
              >
                <span className="btn-icon">🎤</span>
                Start Recording
              </button>
            ) : (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={pauseRecording}
                >
                  <span className="btn-icon">{isPaused ? '▶️' : '⏸️'}</span>
                  {isPaused ? 'Resume' : 'Pause'}
                </button>
                <button
                  className="btn btn-success"
                  onClick={stopRecording}
                >
                  <span className="btn-icon">⏹️</span>
                  Stop & Next Question
                </button>
              </>
            )}
          </div>

          <div className="recording-timer">
            {formatTime(recordingTime)}
          </div>
        </div>

        <div className="question-section">
          <div className="question-card">
            <div className="question-header">
              <span className={`question-type ${currentQuestion.type}`}>
                {currentQuestion.type}
              </span>
              <span className="question-category">{currentQuestion.category}</span>
              {isSpeaking && (
                <span className="ai-speaking-indicator">
                  🔊 AI Assistant Speaking...
                </span>
              )}
            </div>
            
            <h2 className="question-text">{currentQuestion.question}</h2>

            <div className="voice-controls">
              <button
                className="btn btn-sm btn-outline"
                onClick={toggleVoice}
                title={voiceEnabled ? 'Disable voice assistant' : 'Enable voice assistant'}
              >
                {voiceEnabled ? '🔊 Voice On' : '🔇 Voice Off'}
              </button>
              {voiceEnabled && !isRecording && (
                <button
                  className="btn btn-sm btn-outline"
                  onClick={repeatQuestion}
                  disabled={isSpeaking}
                  title="Repeat question"
                >
                  🔁 Repeat Question
                </button>
              )}
            </div>

            <div className="question-tips">
              <h3>💡 Tips for answering:</h3>
              <ul>
                <li>Take a moment to think before answering</li>
                <li>Be specific and provide examples</li>
                <li>Aim for 2-3 minutes per answer</li>
                <li>Speak clearly and at a comfortable pace</li>
              </ul>
            </div>

            {isRecording && transcript && (
              <div className="live-transcript">
                <h3>Live Transcript:</h3>
                <p>{transcript}</p>
              </div>
            )}
          </div>

          <div className="keywords-hint">
            <h4>Key topics to cover:</h4>
            <div className="keywords-list">
              {currentQuestion.expectedKeywords.slice(0, 5).map((keyword, index) => (
                <span key={index} className="keyword-tag">{keyword}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Interview;
