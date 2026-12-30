"use client";
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Minus,
  Plus,
  Maximize2,
  Minimize2,
  Download,
  Clock,
  FolderOpen,
  Lock,
  Film,
  Tv,
  X,
} from 'lucide-react';
import StudentShell, { useStudentUI } from '@/components/student/StudentShell';
import { siteConfig, activeTheme } from '@/config/siteConfig';

const TEXT = {
  si: {
    pageTitle: 'වීඩියෝ පාඩම්',
    loading: 'වීඩියෝ පූරණය වෙමින් පවතී...',
    noVideosTitle: 'වීඩියෝ කිසිවක් නැත',
    noVideosSub: 'ඔබේ පන්තියට අදාළව දැනට වීඩියෝ කිසිවක් පද්ධතියට එක් කර නොමැත.',
    filterLabel: 'විෂය නිර්දේශයේ පාඩම් අනුව තෝරන්න',
    allLessons: 'සියලුම පාඩම්',
    generalLesson: 'සාමාන්‍ය විෂය කරුණු',
    playlistTitle: 'වීඩියෝ ලැයිස්තුව',
    noLessonVideos: 'මෙම පාඩම යටතේ වීඩියෝ නොමැත.',
    play: 'ධාවනය කරන්න',
    pause: 'නවත්වන්න',
    back10: 'තත්පර 10ක් ආපස්සට',
    forward10: 'තත්පර 10ක් ඉදිරියට',
    speedTitle: 'ධාවන වේගය වෙනස් කරන්න',
    fullScreen: 'Full Screen',
    exitFullScreen: 'Exit',
    tutePdf: 'Tute (PDF)',
    comingSoon: 'පසුවට',
  },
  en: {
    pageTitle: 'Video Lessons',
    loading: 'Loading video lessons...',
    noVideosTitle: 'No Videos Available',
    noVideosSub: 'No video lessons have been added for your batch yet.',
    filterLabel: 'Filter by Lesson / Topic',
    allLessons: 'All Lessons',
    generalLesson: 'General Topics',
    playlistTitle: 'Lesson Playlist',
    noLessonVideos: 'No videos found under this lesson.',
    play: 'Play',
    pause: 'Pause',
    back10: 'Rewind 10s',
    forward10: 'Forward 10s',
    speedTitle: 'Change playback speed',
    fullScreen: 'Full Screen',
    exitFullScreen: 'Exit',
    tutePdf: 'Tute (PDF)',
    comingSoon: 'Soon',
  },
};

function VideoLessonsContent() {
  const { user, isDarkMode, lang } = useStudentUI();
  const L = TEXT[lang === 'en' ? 'en' : 'si'];

  const [videos, setVideos] = useState([]);
  const [currentVideo, setCurrentVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLesson, setSelectedLesson] = useState('All');

  const videoContainerRef = useRef(null);
  const playerRef = useRef(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(100);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isPlaying, setIsPlaying] = useState(true);
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  // Sync with real browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      setIsFullscreen(active);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const fetchVideos = async () => {
      setLoading(true);
      try {
        const year = user.alYear || 'All';
        const classes =
          Array.isArray(user.classTypes) && user.classTypes.length > 0
            ? user.classTypes
            : ['Theory'];
        const userEmail = user.email || user.username || '';

        const response = await fetch(`/api/videos?year=${encodeURIComponent(year)}`, {
          cache: 'no-store',
        });
        const data = await response.json().catch(() => ({}));

        if (!cancelled && Array.isArray(data.videos) && data.videos.length > 0) {
          const allowedVideos = data.videos.filter((video) => {
            if (video.videoType === 'PaperDiscussion') return false;

            if (video.isPrivate) {
              if (
                !Array.isArray(video.allowedStudents) ||
                !video.allowedStudents.includes(userEmail)
              ) {
                return false;
              }
            }

            if (Array.isArray(video.classTypes) && video.classTypes.length > 0) {
              const hasAccess = video.classTypes.some((cls) => classes.includes(cls));
              if (!hasAccess) return false;
            } else {
              if (video.category === 'Paper' && !classes.includes('Paper')) return false;
              if (video.category === 'Revision' && !classes.includes('Revision')) return false;
              if (video.category === 'Theory' && !classes.includes('Theory')) return false;
            }

            return true;
          });

          setVideos(allowedVideos);
          setCurrentVideo(allowedVideos[0] || null);
        } else if (!cancelled) {
          setVideos([]);
          setCurrentVideo(null);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchVideos();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    const handleMessage = (event) => {
      if (typeof event.data !== 'string') return;
      try {
        const data = JSON.parse(event.data);
        if (data.event === 'infoDelivery' && data.info) {
          if (data.info.currentTime !== undefined) setCurrentTime(data.info.currentTime);
          if (data.info.duration !== undefined) setDuration(data.info.duration);
          if (data.info.playbackRate !== undefined) setPlaybackRate(data.info.playbackRate);
          if (data.info.playerState !== undefined) setIsPlaying(data.info.playerState === 1);
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const getDownloadUrl = (url) => {
    if (!url) return '#';
    if (url.includes('drive.google.com/file/d/')) {
      const match = url.match(/\/d\/(.+?)\//);
      if (match && match[1]) return `https://drive.google.com/uc?export=download&id=${match[1]}`;
    }
    return url;
  };

  const getSecuredVideoUrl = (ytId) => {
    if (!ytId) return '';
    const originParam = origin ? `&origin=${encodeURIComponent(origin)}` : '';
    return `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&showinfo=0&controls=0&disablekb=1&iv_load_policy=3&fs=0&playsinline=1&enablejsapi=1${originParam}`;
  };

  const sendYouTubeCommand = useCallback((func, args = []) => {
    if (playerRef.current?.contentWindow) {
      playerRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    }
  }, []);

  const onIframeLoad = () => {
    if (playerRef.current?.contentWindow) {
      playerRef.current.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), '*');
    }
  };

  useEffect(() => {
    if (!currentVideo) return;
    const id = setInterval(() => {
      sendYouTubeCommand('getCurrentTime');
      sendYouTubeCommand('getDuration');
    }, 1000);
    return () => clearInterval(id);
  }, [currentVideo, sendYouTubeCommand]);

  const togglePlay = () => {
    sendYouTubeCommand(isPlaying ? 'pauseVideo' : 'playVideo');
    setIsPlaying((p) => !p);
  };
  const skipForward = () => sendYouTubeCommand('seekTo', [currentTime + 10, true]);
  const skipBackward = () => sendYouTubeCommand('seekTo', [Math.max(currentTime - 10, 0), true]);

  const toggleSpeed = () => {
    const nextSpeed = playbackRate >= 2 ? 0.5 : playbackRate + 0.5;
    sendYouTubeCommand('setPlaybackRate', [nextSpeed]);
    setPlaybackRate(nextSpeed);
  };

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    sendYouTubeCommand('seekTo', [time, true]);
  };

  const handleToggleMute = () => {
    if (isMuted) {
      sendYouTubeCommand('unMute');
      setIsMuted(false);
    } else {
      sendYouTubeCommand('mute');
      setIsMuted(true);
    }
  };

  const handleVolumeDown = () => {
    const newVol = Math.max(volumeLevel - 10, 0);
    setVolumeLevel(newVol);
    sendYouTubeCommand('setVolume', [newVol]);
    if (newVol === 0) {
      sendYouTubeCommand('mute');
      setIsMuted(true);
    }
  };

  const handleVolumeUp = () => {
    const newVol = Math.min(volumeLevel + 10, 100);
    setVolumeLevel(newVol);
    sendYouTubeCommand('setVolume', [newVol]);
    if (isMuted) {
      sendYouTubeCommand('unMute');
      setIsMuted(false);
    }
  };

  const toggleFullScreen = async () => {
    const el = videoContainerRef.current;
    try {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (el?.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el?.webkitRequestFullscreen) {
          el.webkitRequestFullscreen();
        } else {
          setIsFullscreen(true);
        }
        try {
          if (screen.orientation?.lock) await screen.orientation.lock('landscape');
        } catch {
          // ignore
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
        setIsFullscreen(false);
        try {
          if (screen.orientation?.unlock) screen.orientation.unlock();
        } catch {
          // ignore
        }
      }
    } catch {
      setIsFullscreen((f) => !f);
    }
  };

  const formatTime = (timeInSeconds) => {
    if (!timeInSeconds || Number.isNaN(timeInSeconds)) return '0:00';
    const m = Math.floor(timeInSeconds / 60);
    const s = Math.floor(timeInSeconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const uniqueLessons = useMemo(
    () => ['All', ...new Set(videos.map((v) => v.lessonName || L.generalLesson))],
    [videos, L.generalLesson]
  );

  const filteredVideos = useMemo(
    () =>
      selectedLesson === 'All'
        ? videos
        : videos.filter((v) => (v.lessonName || L.generalLesson) === selectedLesson),
    [videos, selectedLesson, L.generalLesson]
  );

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const cardBase =
    'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-sm';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Title */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Tv className={`w-6 h-6 ${activeTheme.primaryText}`} />
          {L.pageTitle}
        </h1>
        {user?.alYear && (
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}
          >
            {user.alYear}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Video Player & Controls */}
        <div className="lg:col-span-2 min-w-0 space-y-4">
          {loading ? (
            <div className={`${cardBase} p-16 text-center flex flex-col items-center justify-center`}>
              <div
                className="w-10 h-10 border-4 border-slate-200 dark:border-slate-700 rounded-full animate-spin mb-4"
                style={{ borderTopColor: activeTheme.accentHex }}
              />
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">{L.loading}</p>
            </div>
          ) : currentVideo ? (
            <div className="space-y-4">
              {/* Secured Video Frame */}
              <div
                ref={videoContainerRef}
                className={
                  isFullscreen
                    ? 'bg-black w-screen h-[100dvh] flex flex-col justify-between select-none overflow-hidden'
                    : 'w-full aspect-video bg-black relative rounded-2xl overflow-hidden shadow-lg select-none border border-slate-200/80 dark:border-white/10'
                }
                onContextMenu={(e) => e.preventDefault()}
              >
                {isFullscreen && (
                  <button
                    type="button"
                    onClick={toggleFullScreen}
                    className="fixed top-4 right-4 z-50 bg-white/20 p-2 rounded-full text-white hover:bg-white/40 border border-white/30 backdrop-blur-sm transition"
                    aria-label="Exit fullscreen"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}

                <div className="relative flex-1 min-h-0 w-full h-full bg-black overflow-hidden">
                  {/* Top title mask */}
                  <div className="absolute top-0 inset-x-0 h-9 z-20 bg-gradient-to-b from-black/90 to-transparent pointer-events-none flex items-center px-4 pr-14">
                    <span className="text-white/75 text-xs font-bold truncate max-w-md">
                      {currentVideo.title}
                    </span>
                  </div>

                  {/* Bottom brand mask */}
                  <div className="absolute bottom-0 inset-x-0 h-9 z-20 bg-gradient-to-t from-black/90 to-transparent pointer-events-none flex items-center justify-end px-4">
                    <span className="text-[11px] font-bold text-slate-300/80">
                      {siteConfig.brandName}
                    </span>
                  </div>

                  {/* Click-Shield Overlay: blocks YouTube links/watermarks, toggles Play/Pause */}
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={isPlaying ? L.pause : L.play}
                    className="absolute inset-0 z-10 w-full h-full cursor-pointer bg-transparent focus:outline-none group flex items-center justify-center"
                  >
                    {!isPlaying && (
                      <span className="w-16 h-16 rounded-full bg-black/70 text-white flex items-center justify-center shadow-lg border border-white/20">
                        <Play className="w-7 h-7 fill-white ml-0.5" />
                      </span>
                    )}
                  </button>

                  <iframe
                    ref={playerRef}
                    onLoad={onIframeLoad}
                    className="w-full h-full border-0 pointer-events-none"
                    src={getSecuredVideoUrl(currentVideo.youtubeId)}
                    title={currentVideo.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  />
                </div>

                {/* Fullscreen Controls */}
                {isFullscreen && (
                  <div className="w-full bg-black border-t border-white/15 px-3 py-2.5 md:px-6 md:py-3 z-30 flex flex-col gap-2.5 shrink-0">
                    <div className="flex items-center gap-3 w-full">
                      <span className="text-xs font-bold w-10 text-right text-slate-300 font-mono">
                        {formatTime(currentTime)}
                      </span>
                      <input
                        type="range"
                        min="0"
                        max={duration || 100}
                        value={currentTime}
                        onChange={handleSeek}
                        style={{
                          background: `linear-gradient(to right, #dc2626 ${progressPercent}%, #334155 ${progressPercent}%)`,
                        }}
                        className="flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-red-600 focus:outline-none"
                      />
                      <span className="text-xs font-bold w-10 text-slate-300 font-mono">
                        {formatTime(duration)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900 overflow-hidden">
                          <button
                            type="button"
                            onClick={togglePlay}
                            className="px-3 py-2 text-indigo-400 hover:bg-slate-800 transition"
                            title={isPlaying ? L.pause : L.play}
                          >
                            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={skipBackward}
                            className="px-2.5 py-2 text-slate-300 hover:bg-slate-800 border-l border-slate-700 transition"
                            title={L.back10}
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={skipForward}
                            className="px-2.5 py-2 text-slate-300 hover:bg-slate-800 border-l border-slate-700 transition"
                            title={L.forward10}
                          >
                            <RotateCw className="w-4 h-4" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={toggleSpeed}
                          className="px-3 py-2 rounded-xl border border-slate-700 bg-slate-900 text-amber-400 hover:bg-slate-800 font-bold text-xs transition"
                          title={L.speedTitle}
                        >
                          {playbackRate}x
                        </button>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center rounded-xl border border-slate-700 bg-slate-900 overflow-hidden">
                          <button
                            type="button"
                            onClick={handleVolumeDown}
                            className="px-2.5 py-2 text-slate-300 hover:bg-slate-800 transition"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={handleToggleMute}
                            className="px-2.5 py-2 border-x border-slate-700 hover:bg-slate-800 transition"
                          >
                            {isMuted ? (
                              <VolumeX className="w-4 h-4 text-rose-500" />
                            ) : (
                              <Volume2 className="w-4 h-4 text-indigo-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleVolumeUp}
                            className="px-2.5 py-2 text-slate-300 hover:bg-slate-800 transition"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={toggleFullScreen}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 text-white hover:bg-slate-800 px-3 py-2 text-xs font-bold transition"
                        >
                          <Minimize2 className="w-4 h-4" /> {L.exitFullScreen}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Standard Controls Bar */}
              <div className={`${cardBase} p-4 sm:p-5 flex flex-col gap-4`}>
                <div className="flex items-center gap-3 w-full">
                  <span className="text-xs font-bold w-10 text-right text-slate-500 dark:text-slate-400 font-mono">
                    {formatTime(currentTime)}
                  </span>
                  <input
                    type="range"
                    min="0"
                    max={duration || 100}
                    value={currentTime}
                    onChange={handleSeek}
                    style={{
                      background: `linear-gradient(to right, #dc2626 ${progressPercent}%, ${
                        isDarkMode ? '#334155' : '#e2e8f0'
                      } ${progressPercent}%)`,
                    }}
                    className="flex-1 h-2 rounded-lg appearance-none cursor-pointer accent-red-600 focus:outline-none"
                  />
                  <span className="text-xs font-bold w-10 text-slate-500 dark:text-slate-400 font-mono">
                    {formatTime(duration)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 overflow-hidden">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className={`px-3.5 py-2.5 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition ${activeTheme.primaryText}`}
                        title={isPlaying ? L.pause : L.play}
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={skipBackward}
                        className="px-3 py-2.5 border-l border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition"
                        title={L.back10}
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={skipForward}
                        className="px-3 py-2.5 border-l border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition"
                        title={L.forward10}
                      >
                        <RotateCw className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={toggleSpeed}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-amber-600 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold text-xs transition"
                      title={L.speedTitle}
                    >
                      {playbackRate}x Speed
                    </button>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 overflow-hidden">
                      <button
                        type="button"
                        onClick={handleVolumeDown}
                        className="px-2.5 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        className="px-2.5 py-2.5 border-x border-slate-200 dark:border-white/10 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition"
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4 text-rose-500" />
                        ) : (
                          <Volume2 className={`w-4 h-4 ${activeTheme.primaryText}`} />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleVolumeUp}
                        className="px-2.5 py-2.5 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={toggleFullScreen}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                    >
                      <Maximize2 className="w-4 h-4" /> {L.fullScreen}
                    </button>

                    {currentVideo.tuteUrl ? (
                      <a
                        href={getDownloadUrl(currentVideo.tuteUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded-xl text-white px-4 py-2.5 text-xs font-bold shadow-sm transition ${activeTheme.primaryBg}`}
                      >
                        <Download className="w-4 h-4" /> {L.tutePdf}
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-xs font-semibold text-slate-400 cursor-not-allowed"
                      >
                        <Clock className="w-3.5 h-3.5" /> {L.comingSoon}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Current Video Info */}
              <div className={`${cardBase} p-5`}>
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                  <span
                    className="text-[11px] px-2.5 py-0.5 rounded-full font-bold text-white uppercase tracking-wider"
                    style={{ backgroundColor: activeTheme.accentHex }}
                  >
                    {currentVideo.category || 'Theory'}
                  </span>
                  {currentVideo.lessonName && (
                    <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-md font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      <FolderOpen className="w-3.5 h-3.5" /> {currentVideo.lessonName}
                    </span>
                  )}
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white leading-snug">
                  {currentVideo.title}
                </h2>
              </div>
            </div>
          ) : (
            <div className={`${cardBase} p-16 text-center`}>
              <Film className="w-12 h-12 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-1">
                {L.noVideosTitle}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">{L.noVideosSub}</p>
            </div>
          )}
        </div>

        {/* Right: Lesson Filter + Playlist */}
        {videos.length > 0 && (
          <div className="space-y-4">
            <div className={`${cardBase} p-4`}>
              <label
                className={`block text-[11px] font-bold uppercase tracking-wider mb-2 ${activeTheme.primaryText}`}
              >
                {L.filterLabel}
              </label>
              <select
                value={selectedLesson}
                onChange={(e) => setSelectedLesson(e.target.value)}
                className={`w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 transition ${activeTheme.ringFocus}`}
              >
                {uniqueLessons.map((lesson, idx) => (
                  <option key={idx} value={lesson}>
                    {lesson === 'All' ? L.allLessons : lesson}
                  </option>
                ))}
              </select>
            </div>

            <div className={`${cardBase} p-4 sm:p-5 max-h-[68vh] flex flex-col`}>
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/80 dark:border-white/10">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Film className={`w-4 h-4 ${activeTheme.primaryText}`} />
                  {L.playlistTitle}
                </h3>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full border ${activeTheme.primarySoftBg} ${activeTheme.primaryText} ${activeTheme.primaryBorder}`}
                >
                  {filteredVideos.length}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
                {filteredVideos.map((video) => {
                  const isActive = currentVideo?._id === video._id;
                  return (
                    <button
                      key={video._id}
                      type="button"
                      onClick={() => setCurrentVideo(video)}
                      className={`w-full flex gap-3 p-2.5 rounded-xl text-left transition border ${
                        isActive
                          ? `${activeTheme.primarySoftBg}${activeTheme.primaryBorder}`
                          : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="w-24 h-14 bg-slate-800 rounded-lg overflow-hidden shrink-0 relative">
                        <img
                          src={`https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`}
                          alt={video.title}
                          className="w-full h-full object-cover opacity-85"
                        />
                        {isActive && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                            <Play className="w-5 h-5 text-white fill-white" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-center">
                        <h4
                          className={`text-xs line-clamp-2 leading-snug flex items-start gap-1 ${
                            isActive
                              ? `font-bold ${activeTheme.primaryText}`
                              : 'font-semibold text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {video.isPrivate && (
                            <Lock className="w-3 h-3 text-purple-500 shrink-0 mt-0.5" />
                          )}
                          <span>{video.title}</span>
                        </h4>
                        <span className="text-[10px] mt-1 font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 w-fit">
                          {video.category || 'Theory'}
                        </span>
                      </div>
                    </button>
                  );
                })}

                {filteredVideos.length === 0 && (
                  <p className="text-center text-xs text-slate-400 py-8">{L.noLessonVideos}</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VideoLessonsPage() {
  return (
    <StudentShell>
      <VideoLessonsContent />
    </StudentShell>
  );
}