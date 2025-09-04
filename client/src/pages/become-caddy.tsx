import React, { useState } from 'react';
import { ArrowLeft, DollarSign, Star, MapPin, Camera, Upload, CheckCircle, Award, Clock, Phone, Mail } from 'lucide-react';
import { useLocation } from 'wouter';

interface CaddyApplication {
  personalInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
  };
  golfExperience: {
    handicap: number;
    yearsPlaying: number;
    experienceLevel: 'Beginner' | 'Intermediate' | 'Expert' | 'Professional';
    previousCaddyExperience: boolean;
    coursesKnown: string[];
  };
  availability: {
    availableDays: string[];
    preferredTimeSlots: string[];
    hoursPerWeek: number;
  };
  pricing: {
    hourlyRate: number;
    specialtyServices: string[];
  };
  documents: {
    profilePhoto: File | null;
    golfCertifications: File[];
    references: string[];
  };
}

export default function BecomeCaddy() {
  const [, navigate] = useLocation();
  const [currentStep, setCurrentStep] = useState(1);
  const [application, setApplication] = useState<CaddyApplication>({
    personalInfo: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: ''
    },
    golfExperience: {
      handicap: 0,
      yearsPlaying: 0,
      experienceLevel: 'Intermediate',
      previousCaddyExperience: false,
      coursesKnown: []
    },
    availability: {
      availableDays: [],
      preferredTimeSlots: [],
      hoursPerWeek: 10
    },
    pricing: {
      hourlyRate: 50,
      specialtyServices: []
    },
    documents: {
      profilePhoto: null,
      golfCertifications: [],
      references: []
    }
  });

  const totalSteps = 5;

  const updatePersonalInfo = (field: string, value: string) => {
    setApplication(prev => ({
      ...prev,
      personalInfo: { ...prev.personalInfo, [field]: value }
    }));
  };

  const updateGolfExperience = (field: string, value: any) => {
    setApplication(prev => ({
      ...prev,
      golfExperience: { ...prev.golfExperience, [field]: value }
    }));
  };

  const updateAvailability = (field: string, value: any) => {
    setApplication(prev => ({
      ...prev,
      availability: { ...prev.availability, [field]: value }
    }));
  };

  const updatePricing = (field: string, value: any) => {
    setApplication(prev => ({
      ...prev,
      pricing: { ...prev.pricing, [field]: value }
    }));
  };

  const toggleAvailableDay = (day: string) => {
    setApplication(prev => ({
      ...prev,
      availability: {
        ...prev.availability,
        availableDays: prev.availability.availableDays.includes(day)
          ? prev.availability.availableDays.filter(d => d !== day)
          : [...prev.availability.availableDays, day]
      }
    }));
  };

  const toggleSpecialtyService = (service: string) => {
    setApplication(prev => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        specialtyServices: prev.pricing.specialtyServices.includes(service)
          ? prev.pricing.specialtyServices.filter(s => s !== service)
          : [...prev.pricing.specialtyServices, service]
      }
    }));
  };

  const submitApplication = async () => {
    try {
      // In a real app, this would submit to the backend
      const response = await fetch('/api/caddies/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...application,
          status: 'pending_review'
        }),
      });

      if (response.ok) {
        alert('🎉 Application submitted successfully! You\'ll receive an email within 24-48 hours about your application status.');
        navigate('/settings');
      } else {
        alert('Error submitting application. Please try again.');
      }
    } catch (error) {
      console.error('Error submitting application:', error);
      alert('Error submitting application. Please try again.');
    }
  };

  const nextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      submitApplication();
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">Personal Information</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input
                  type="text"
                  value={application.personalInfo.firstName}
                  onChange={(e) => updatePersonalInfo('firstName', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  data-testid="input-first-name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input
                  type="text"
                  value={application.personalInfo.lastName}
                  onChange={(e) => updatePersonalInfo('lastName', e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  data-testid="input-last-name"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={application.personalInfo.email}
                onChange={(e) => updatePersonalInfo('email', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                data-testid="input-email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={application.personalInfo.phone}
                onChange={(e) => updatePersonalInfo('phone', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                data-testid="input-phone"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
              <input
                type="date"
                value={application.personalInfo.dateOfBirth}
                onChange={(e) => updatePersonalInfo('dateOfBirth', e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                data-testid="input-date-of-birth"
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">Golf Experience</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Golf Handicap</label>
                <input
                  type="number"
                  min="0"
                  max="54"
                  value={application.golfExperience.handicap}
                  onChange={(e) => updateGolfExperience('handicap', Number(e.target.value))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  data-testid="input-handicap"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Years Playing Golf</label>
                <input
                  type="number"
                  min="0"
                  value={application.golfExperience.yearsPlaying}
                  onChange={(e) => updateGolfExperience('yearsPlaying', Number(e.target.value))}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  data-testid="input-years-playing"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Experience Level</label>
              <div className="grid grid-cols-2 gap-2">
                {['Beginner', 'Intermediate', 'Expert', 'Professional'].map((level) => (
                  <button
                    key={level}
                    onClick={() => updateGolfExperience('experienceLevel', level)}
                    className={`p-3 rounded-lg border-2 font-medium transition-all ${
                      application.golfExperience.experienceLevel === level
                        ? 'border-green-500 bg-green-50 text-green-800'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-green-300'
                    }`}
                    data-testid={`level-${level.toLowerCase()}`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="previousExperience"
                checked={application.golfExperience.previousCaddyExperience}
                onChange={(e) => updateGolfExperience('previousCaddyExperience', e.target.checked)}
                className="w-5 h-5 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                data-testid="checkbox-previous-experience"
              />
              <label htmlFor="previousExperience" className="text-sm font-medium text-gray-700">
                I have previous caddy experience
              </label>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">Availability & Schedule</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Available Days</label>
              <div className="grid grid-cols-4 gap-2">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => (
                  <button
                    key={day}
                    onClick={() => toggleAvailableDay(day)}
                    className={`p-2 rounded-lg border-2 text-sm font-medium transition-all ${
                      application.availability.availableDays.includes(day)
                        ? 'border-green-500 bg-green-50 text-green-800'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-green-300'
                    }`}
                    data-testid={`day-${day.toLowerCase()}`}
                  >
                    {day.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Preferred Time Slots</label>
              <div className="grid grid-cols-2 gap-2">
                {['Early Morning (6-9 AM)', 'Morning (9-12 PM)', 'Afternoon (12-3 PM)', 'Late Afternoon (3-6 PM)'].map((slot) => (
                  <button
                    key={slot}
                    onClick={() => {
                      const slots = application.availability.preferredTimeSlots;
                      const newSlots = slots.includes(slot)
                        ? slots.filter(s => s !== slot)
                        : [...slots, slot];
                      updateAvailability('preferredTimeSlots', newSlots);
                    }}
                    className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                      application.availability.preferredTimeSlots.includes(slot)
                        ? 'border-green-500 bg-green-50 text-green-800'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-green-300'
                    }`}
                    data-testid={`slot-${slot.replace(/\s+/g, '-').toLowerCase()}`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hours per Week: {application.availability.hoursPerWeek} hours
              </label>
              <input
                type="range"
                min="5"
                max="40"
                value={application.availability.hoursPerWeek}
                onChange={(e) => updateAvailability('hoursPerWeek', Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider-green"
                data-testid="hours-per-week-slider"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>5 hours</span>
                <span>40 hours</span>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">Pricing & Services</h3>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Hourly Rate: ${application.pricing.hourlyRate}/hour
              </label>
              <input
                type="range"
                min="25"
                max="150"
                step="5"
                value={application.pricing.hourlyRate}
                onChange={(e) => updatePricing('hourlyRate', Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider-green"
                data-testid="hourly-rate-slider"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>$25/hr</span>
                <span>$150/hr</span>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                💡 Recommended rates: Beginner ($25-40), Intermediate ($40-70), Expert ($70-100), Professional ($100-150)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Specialty Services (Optional)</label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  'Course Management Strategy',
                  'Mental Game Coaching',
                  'Club Selection Advice',
                  'Green Reading Expertise',
                  'Tournament Preparation',
                  'Beginner-Friendly Instruction',
                  'Advanced Shot Analysis',
                  'Equipment Recommendations'
                ].map((service) => (
                  <label key={service} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={application.pricing.specialtyServices.includes(service)}
                      onChange={() => toggleSpecialtyService(service)}
                      className="w-5 h-5 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                      data-testid={`service-${service.replace(/\s+/g, '-').toLowerCase()}`}
                    />
                    <span className="text-sm font-medium text-gray-700">{service}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-gray-900">Review & Submit</h3>
            
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div>
                <h4 className="font-semibold text-gray-900">Personal Information</h4>
                <p className="text-sm text-gray-600">{application.personalInfo.firstName} {application.personalInfo.lastName}</p>
                <p className="text-sm text-gray-600">{application.personalInfo.email} • {application.personalInfo.phone}</p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900">Golf Experience</h4>
                <p className="text-sm text-gray-600">
                  Handicap: {application.golfExperience.handicap} • {application.golfExperience.yearsPlaying} years playing • {application.golfExperience.experienceLevel}
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900">Availability</h4>
                <p className="text-sm text-gray-600">
                  {application.availability.availableDays.length} days/week • {application.availability.hoursPerWeek} hours/week
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-900">Pricing</h4>
                <p className="text-sm text-gray-600">
                  ${application.pricing.hourlyRate}/hour • {application.pricing.specialtyServices.length} specialty services
                </p>
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <CheckCircle className="h-6 w-6 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-green-900">Ready to Submit!</h4>
                  <p className="text-sm text-green-700">
                    Your application will be reviewed within 24-48 hours. Once approved, you'll start earning money helping golfers improve their game!
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-yellow-900 mb-2">💰 Earning Potential</h4>
              <div className="space-y-1 text-sm text-yellow-800">
                <p>• Average caddy earns $50-80/hour</p>
                <p>• Top-rated caddies earn $100-150/hour</p>
                <p>• Work 10-20 hours/week = $500-$3,000/month</p>
                <p>• Peak season earnings can reach $5,000+/month</p>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-white border-b border-gray-200 z-50 px-4 py-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/settings')}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <ArrowLeft className="h-6 w-6 text-gray-700" />
          </button>
          <h1 className="text-xl font-bold text-gradient">Become a Caddy</h1>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="px-4 py-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Step {currentStep} of {totalSteps}</span>
          <span className="text-sm text-gray-500">{Math.round((currentStep / totalSteps) * 100)}% Complete</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className="bg-gradient-to-r from-green-500 to-blue-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Content */}
      <div className="px-4 pb-24">
        <div className="feed-card p-6">
          {renderStepContent()}
        </div>

        {/* Navigation Buttons */}
        <div className="flex space-x-3 mt-6">
          {currentStep > 1 && (
            <button
              onClick={prevStep}
              className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
              data-testid="button-previous"
            >
              Previous
            </button>
          )}
          <button
            onClick={nextStep}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-lg font-medium hover:from-green-600 hover:to-blue-700"
            data-testid="button-next"
          >
            {currentStep === totalSteps ? 'Submit Application' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}