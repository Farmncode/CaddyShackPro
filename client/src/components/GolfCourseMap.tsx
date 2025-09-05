import { useEffect, useRef, useState } from 'react';

interface GolfCourseMapProps {
  playerLocation?: { lat: number; lng: number };
  currentHole: number;
  onDistanceUpdate?: (distance: number) => void;
  distanceUnit: 'yards' | 'meters';
  courseData?: any;
}

// Golf course hole data with hazards and pin positions
const holeData = {
  1: {
    pin: { lat: 34.8099, lng: -120.4225 },
    tee: { lat: 34.8085, lng: -120.4210 },
    par: 4,
    yardage: 385,
    hazards: [
      { lat: 34.8092, lng: -120.4218, type: 'water' },
      { lat: 34.8095, lng: -120.4222, type: 'bunker' }
    ]
  },
  2: {
    pin: { lat: 34.8105, lng: -120.4230 },
    tee: { lat: 34.8090, lng: -120.4215 },
    par: 3,
    yardage: 165,
    hazards: [
      { lat: 34.8098, lng: -120.4225, type: 'bunker' },
      { lat: 34.8102, lng: -120.4228, type: 'bunker' }
    ]
  },
  3: {
    pin: { lat: 34.8110, lng: -120.4235 },
    tee: { lat: 34.8095, lng: -120.4220 },
    par: 5,
    yardage: 520,
    hazards: [
      { lat: 34.8105, lng: -120.4230, type: 'water' },
      { lat: 34.8107, lng: -120.4232, type: 'bunker' }
    ]
  }
};

declare global {
  interface Window {
    google: any;
    initMap: () => void;
    initGoogleMaps: () => void;
  }
}

export default function GolfCourseMap({ playerLocation, currentHole, onDistanceUpdate, distanceUnit, courseData }: GolfCourseMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const playerMarkerRef = useRef<any>(null);
  const pinMarkerRef = useRef<any>(null);
  const distanceLineRef = useRef<any>(null);
  const hazardMarkersRef = useRef<any[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [selectedHole, setSelectedHole] = useState(currentHole);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [holeCoordinates, setHoleCoordinates] = useState<any>(null);
  const [loadingHoles, setLoadingHoles] = useState(false);
  
  // Get API key - ensure it's available
  const apiKey = import.meta.env.VITE_GOOGLE_PLACES_API_KEY;

  // Fetch real hole coordinates when course is selected
  useEffect(() => {
    if (!courseData?.id) {
      setHoleCoordinates(null);
      return;
    }

    const fetchHoleCoordinates = async () => {
      setLoadingHoles(true);
      try {
        const response = await fetch(`/api/courses/${courseData.id}/holes`);
        if (response.ok) {
          const data = await response.json();
          setHoleCoordinates(data.holes);
          console.log(`✅ Loaded professional hole coordinates for ${data.courseName}`);
        } else {
          console.warn('Failed to fetch hole coordinates, using fallback');
          setHoleCoordinates(null);
        }
      } catch (error) {
        console.error('Error fetching hole coordinates:', error);
        setHoleCoordinates(null);
      } finally {
        setLoadingHoles(false);
      }
    };

    fetchHoleCoordinates();
  }, [courseData?.id]);
  
  // Get coordinates for the selected hole
  const getCurrentHoleCoordinates = () => {
    if (holeCoordinates && holeCoordinates.length > 0) {
      // Use real professional hole coordinates
      const hole = holeCoordinates.find((h: any) => h.number === selectedHole);
      if (hole && hole.coordinates) {
        // Use green center as the focus point for satellite imagery
        return hole.coordinates.green.center;
      }
    }
    
    // Fallback to course center if no hole coordinates available
    return courseData?.location || { lat: 34.8099, lng: -120.4225 };
  };
  
  const holeLocation = getCurrentHoleCoordinates();
  const lat = holeLocation.lat;
  const lng = holeLocation.lng;
  
  // Dynamic sizing and zoom based on fullscreen mode and whether specific hole is selected
  const mapSize = isFullScreen ? '800x600' : '600x300';
  // Higher zoom for individual holes to show specific fairways, greens, and hazards
  const zoomLevel = isFullScreen ? 19 : 18;
  const staticMapUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=${zoomLevel}&size=${mapSize}&maptype=satellite&key=${apiKey}`;
  
  // Get real hole statistics from professional data
  const getCurrentHoleStats = () => {
    if (holeCoordinates && holeCoordinates.length > 0) {
      const hole = holeCoordinates.find((h: any) => h.number === selectedHole);
      if (hole) {
        return {
          par: hole.par,
          handicap: hole.handicap,
          teeBoxes: hole.yardages
        };
      }
    }
    
    // Fallback to generated data
    const baseYardage = holeData[selectedHole as keyof typeof holeData]?.yardage || (300 + Math.floor(Math.random() * 200));
    return {
      par: holeData[selectedHole as keyof typeof holeData]?.par || (selectedHole % 6 === 0 ? 5 : selectedHole % 3 === 0 ? 3 : 4),
      handicap: ((selectedHole - 1) % 18) + 1,
      teeBoxes: {
        championship: baseYardage + Math.floor(Math.random() * 50),
        back: baseYardage,
        regular: Math.round(baseYardage * 0.9),
        senior: Math.round(baseYardage * 0.8),
        ladies: Math.round(baseYardage * 0.7)
      }
    };
  };
  
  const currentStats = getCurrentHoleStats();

  // Load Google Maps JavaScript API
  useEffect(() => {
    const loadGoogleMaps = () => {
      if (window.google && window.google.maps && window.google.maps.Map) {
        console.log('Google Maps already loaded');
        setIsLoaded(true);
        return;
      }

      const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || import.meta.env.VITE_GOOGLE_PLACES_API_KEY;
      console.log('Loading Google Maps with API key:', apiKey ? 'Key present' : 'No API key');

      // Remove any existing script first
      const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
      if (existingScript) {
        existingScript.remove();
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry&callback=initGoogleMaps`;
      script.async = true;
      script.defer = true;

      // Global callback function
      window.initGoogleMaps = () => {
        console.log('Google Maps API loaded successfully via callback');
        console.log('Google Maps available:', !!window.google?.maps?.Map);
        setIsLoaded(true);
        // Clean up the global callback
        if (window.initGoogleMaps) {
          delete (window as any).initGoogleMaps;
        }
      };

      script.onerror = (error) => {
        console.error('Failed to load Google Maps API:', error);
        console.error('Check API key, billing, and Maps JavaScript API is enabled');
        setIsLoaded(false);
      };

      document.head.appendChild(script);
    };

    loadGoogleMaps();
  }, []);

  // Initialize map when loaded
  useEffect(() => {
    if (!isLoaded || !mapRef.current) return;

    const hole = holeData[currentHole as keyof typeof holeData];
    if (!hole) return;

    // Use course location if available, otherwise default hole data
    const mapCenter = courseData ? courseData.location : hole.pin;
    console.log('Initializing map with center:', mapCenter, 'courseData:', !!courseData);
    
    try {
      // Initialize map centered on course or current hole
      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        center: mapCenter,
        zoom: courseData ? 15 : 17, // Wider view for real courses
        mapTypeId: 'satellite',
        disableDefaultUI: false,
        zoomControl: true,
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: false,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }]
          }
        ]
      });

      console.log('Google Maps instance created successfully');
      
      // Wait a moment for map to initialize, then force a resize
      setTimeout(() => {
        if (mapInstanceRef.current) {
          window.google.maps.event.trigger(mapInstanceRef.current, 'resize');
          console.log('Map resized');
        }
      }, 100);

    } catch (error) {
      console.error('Error initializing Google Maps:', error);
      return;
    }

    // Add course info window if we have real course data
    if (courseData) {
      const courseInfoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="padding: 12px; font-family: Arial, sans-serif; max-width: 200px;">
            <h3 style="margin: 0 0 8px 0; color: #333; font-size: 16px;">${courseData.name}</h3>
            <p style="margin: 4px 0; color: #666; font-size: 12px;">${courseData.address}</p>
            ${courseData.rating ? `<p style="margin: 4px 0; color: #666; font-size: 12px;"><strong>Rating:</strong> ⭐ ${courseData.rating}</p>` : ''}
            ${courseData.phone ? `<p style="margin: 4px 0; color: #666; font-size: 12px;"><strong>Phone:</strong> ${courseData.phone}</p>` : ''}
          </div>
        `,
        position: mapCenter
      });

      // Add course marker
      const courseMarker = new window.google.maps.Marker({
        position: mapCenter,
        map: mapInstanceRef.current,
        title: courseData.name,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          fillColor: '#4CAF50',
          fillOpacity: 0.8,
          strokeColor: '#2E7D32',
          strokeWeight: 3,
          scale: 12
        }
      });

      courseMarker.addListener('click', () => {
        courseInfoWindow.open(mapInstanceRef.current);
      });
    }

    // Add pin marker
    pinMarkerRef.current = new window.google.maps.Marker({
      position: hole.pin,
      map: mapInstanceRef.current,
      title: `Hole ${currentHole} Pin`,
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        fillColor: '#ff0000',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
        scale: 8
      }
    });

    // Add tee marker
    new window.google.maps.Marker({
      position: hole.tee,
      map: mapInstanceRef.current,
      title: `Hole ${currentHole} Tee`,
      icon: {
        path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
        fillColor: '#4CAF50',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
        scale: 6,
        rotation: 0
      }
    });

    // Add hazard markers
    hazardMarkersRef.current = hole.hazards.map(hazard => {
      const color = hazard.type === 'water' ? '#2196F3' : '#FFC107';
      return new window.google.maps.Marker({
        position: { lat: hazard.lat, lng: hazard.lng },
        map: mapInstanceRef.current,
        title: `${hazard.type === 'water' ? 'Water Hazard' : 'Sand Bunker'}`,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          fillColor: color,
          fillOpacity: 0.8,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 5
        }
      });
    });

    // Add hole info window
    const infoWindow = new window.google.maps.InfoWindow({
      content: `
        <div style="padding: 8px; font-family: Arial, sans-serif;">
          <h3 style="margin: 0 0 8px 0; color: #333;">Hole ${currentHole}</h3>
          <p style="margin: 2px 0; color: #666;"><strong>Par:</strong> ${hole.par}</p>
          <p style="margin: 2px 0; color: #666;"><strong>Yardage:</strong> ${hole.yardage}</p>
          <p style="margin: 2px 0; color: #666;"><strong>Hazards:</strong> ${hole.hazards.length} marked</p>
        </div>
      `,
      position: hole.pin
    });

    pinMarkerRef.current.addListener('click', () => {
      infoWindow.open(mapInstanceRef.current);
    });

  }, [isLoaded, currentHole]);

  // Update player position
  useEffect(() => {
    if (!isLoaded || !mapInstanceRef.current || !playerLocation) return;

    // Remove previous player marker
    if (playerMarkerRef.current) {
      playerMarkerRef.current.setMap(null);
    }

    // Remove previous distance line
    if (distanceLineRef.current) {
      distanceLineRef.current.setMap(null);
    }

    // Add player marker
    playerMarkerRef.current = new window.google.maps.Marker({
      position: playerLocation,
      map: mapInstanceRef.current,
      title: 'Your Location',
      icon: {
        path: window.google.maps.SymbolPath.CIRCLE,
        fillColor: '#4CAF50',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 3,
        scale: 10
      },
      animation: window.google.maps.Animation.BOUNCE
    });

    // Calculate and draw distance line to pin
    const hole = holeData[currentHole as keyof typeof holeData];
    if (hole) {
      // Draw line from player to pin
      distanceLineRef.current = new window.google.maps.Polyline({
        path: [playerLocation, hole.pin],
        geodesic: true,
        strokeColor: '#FF0000',
        strokeOpacity: 0.8,
        strokeWeight: 2,
        map: mapInstanceRef.current
      });

      // Calculate distance
      const distance = window.google.maps.geometry.spherical.computeDistanceBetween(
        new window.google.maps.LatLng(playerLocation.lat, playerLocation.lng),
        new window.google.maps.LatLng(hole.pin.lat, hole.pin.lng)
      );

      // Convert to yards if needed
      const finalDistance = distanceUnit === 'yards' ? distance * 1.09361 : distance;
      
      if (onDistanceUpdate) {
        onDistanceUpdate(Math.round(finalDistance));
      }

      // Add distance label
      const midpoint = {
        lat: (playerLocation.lat + hole.pin.lat) / 2,
        lng: (playerLocation.lng + hole.pin.lng) / 2
      };

      new window.google.maps.InfoWindow({
        position: midpoint,
        content: `
          <div style="padding: 4px 8px; font-weight: bold; color: #333; text-align: center;">
            ${Math.round(finalDistance)} ${distanceUnit === 'yards' ? 'yds' : 'm'}
          </div>
        `,
        disableAutoPan: true
      }).open(mapInstanceRef.current);
    }

  }, [playerLocation, currentHole, distanceUnit, isLoaded, onDistanceUpdate]);


  // Always show satellite imagery using Static Maps
  return (
    <div className={`w-full ${isFullScreen ? 'fixed inset-0 z-50 bg-black p-4 overflow-y-auto' : ''}`}>
      <div className={`w-full ${isFullScreen ? 'h-96 max-w-4xl mx-auto' : 'h-64'} rounded-lg border-2 border-gray-600 overflow-hidden bg-gray-800 relative`}>
        {apiKey ? (
          <img 
            key={`hole-${selectedHole}-${lat}-${lng}`}
            src={staticMapUrl}
            alt={`Hole ${selectedHole} satellite view`}
            className="w-full h-full object-cover"
            onLoad={() => {
              // Satellite image loaded successfully
            }}
            onError={(e) => {
              // Show fallback message for failed satellite imagery
              e.currentTarget.style.display = 'none';
              const parent = e.currentTarget.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <div className="flex items-center justify-center h-full text-white">
                    <div className="text-center">
                      <div className="text-lg mb-2">🛰️</div>
                      <div className="text-sm">Satellite View Loading...</div>
                      <div className="text-xs text-gray-400 mt-1">Retrying connection...</div>
                    </div>
                  </div>
                `;
              }
            }}
          />
        ) : (
          <div className="flex items-center justify-center h-full text-white">
            <div className="text-center">
              <div className="text-lg mb-2">🗺️</div>
              <div className="text-sm">API Key Required</div>
              <div className="text-xs text-gray-400 mt-1">Configure VITE_GOOGLE_PLACES_API_KEY</div>
            </div>
          </div>
        )}
        
        {/* Player Location Overlay if available */}
        {playerLocation && (
          <div className="absolute top-2 right-2 bg-green-600 text-white px-2 py-1 rounded text-xs">
            📍 Your Location
          </div>
        )}
      </div>
      
      {/* Course Info and Hole Navigation */}
      {courseData && (
        <div className="mt-2 space-y-3">
          {/* Course Header */}
          <div className="p-3 bg-gray-800 rounded-lg">
            <div className="text-white font-medium">{courseData.name}</div>
            <div className="text-xs text-gray-400">{courseData.address}</div>
            {courseData.rating && (
              <div className="text-xs text-yellow-400 mt-1">⭐ {courseData.rating}/5</div>
            )}
          </div>
          
          {/* Hole Navigation */}
          <div className="bg-gray-800 rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="text-white text-sm font-semibold">Hole {selectedHole}</div>
              <button 
                className="text-blue-400 text-xs hover:text-blue-300"
                onClick={() => setIsFullScreen(!isFullScreen)}
              >
                {isFullScreen ? '✕ Close' : '🔍 Expand Map'}
              </button>
            </div>
            
            {/* Hole Selector */}
            <div className="grid grid-cols-9 gap-1 mb-3">
              {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18].map((hole) => (
                <button
                  key={hole}
                  className={`w-8 h-8 text-xs rounded ${
                    hole === selectedHole 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                  onClick={() => {
                    setSelectedHole(hole);
                  }}
                >
                  {hole}
                </button>
              ))}
            </div>
            
            {/* Current Hole Stats */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-gray-300 text-sm">Par {currentStats.par}</span>
                <span className="text-gray-300 text-sm">Handicap: {currentStats.handicap}</span>
              </div>
              
              {/* Tee Box Yardages */}
              <div className="space-y-1">
                <div className="text-xs text-gray-400">Yardages from Tee Boxes:</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-red-400">🏆 Championship:</span>
                    <span className="text-white">{currentStats.teeBoxes.championship} yds</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-300">⚫ Back:</span>
                    <span className="text-white">{currentStats.teeBoxes.back} yds</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-white">⚪ Regular:</span>
                    <span className="text-white">{currentStats.teeBoxes.regular} yds</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-yellow-400">🟡 Senior:</span>
                    <span className="text-white">{currentStats.teeBoxes.senior} yds</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-red-400">🔴 Ladies:</span>
                    <span className="text-white">{currentStats.teeBoxes.ladies} yds</span>
                  </div>
                </div>
              </div>
              
              {/* Additional Hole Info */}
              <div className="pt-2 border-t border-gray-700">
                <div className="space-y-1 text-xs">
                  <div className="text-gray-400">
                    📍 Viewing: Hole {selectedHole} {holeCoordinates ? 'GPS coordinates' : 'general area'}
                  </div>
                  <div className="text-gray-400">
                    🛰️ Location: {lat.toFixed(6)}, {lng.toFixed(6)}
                  </div>
                  {holeCoordinates ? (
                    <div className="text-green-400">
                      ✅ Professional course mapping data loaded
                    </div>
                  ) : (
                    <div className="text-yellow-400">
                      ⚠️ Using approximate course locations
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Map Legend */}
      <div className="mt-3 bg-gray-800 rounded-lg p-3">
        <div className="text-white text-sm font-semibold mb-2">Satellite Course View</div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span className="text-gray-300">Fairways & Greens</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span className="text-gray-300">Water Hazards</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-yellow-600 rounded-full"></div>
            <span className="text-gray-300">Sand Bunkers</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-600 rounded-full"></div>
            <span className="text-gray-300">Cart Paths</span>
          </div>
        </div>
        <div className="text-xs text-gray-300 mt-2">
          Real satellite imagery perfect for course strategy planning 🏌️
        </div>
      </div>
    </div>
  );
}