import { useState, useRef } from 'react'
import './App.css'

function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [segmentedImage, setSegmentedImage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [metrics, setMetrics] = useState<{
    diseasePixels: number;
    totalPixels: number;
    diseasePercentage: number
  } | null>(null)
  const [showInfoModal, setShowInfoModal] = useState(false)
  const [modelVariant, setModelVariant] = useState<string>('B0')
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select a valid image file')
        return
      }

      setError(null)
      setSegmentedImage(null)
      setMetrics(null)

      // Simpan file object
      setSelectedFile(file)
      console.log('📁 File saved:', file.name, file.type, file.size)

      const reader = new FileReader()
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSegment = async () => {
    console.log('🔍 Analyze Image button clicked!')
    console.log('Selected file state:', selectedFile)

    if (!selectedFile) {
      console.error('❌ No file selected!')
      setError('Please select an image first')
      return
    }

    console.log('📁 Using file:', selectedFile.name, selectedFile.type, selectedFile.size)

    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('file', selectedFile, selectedFile.name)
    formData.append('visualization', 'both')
    formData.append('variant', modelVariant)

    // Log FormData contents
    console.log('📦 FormData contents:')
    for (const pair of formData.entries()) {
      console.log(`  ${pair[0]}:`, pair[1])
    }

    console.log('📤 Sending request to backend...')

    try {
      const response = await fetch('http://localhost:5000/api/segmentation/predict', {
        method: 'POST',
        body: formData,
      })

      console.log('📥 Response status:', response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ Response error:', errorText)
        throw new Error(`Segmentation failed: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()
      console.log('✅ Response data:', data)

      // Check if response is successful
      if (!data.success) {
        throw new Error(data.error || 'Segmentation failed')
      }

      // Extract data from response
      const responseData = data.data

      // Set segmented image (use overlay if available, otherwise mask)
      if (responseData.overlay_base64) {
        setSegmentedImage(`data:image/png;base64,${responseData.overlay_base64}`)
        console.log('✅ Overlay image set!')
      } else if (responseData.mask_base64) {
        setSegmentedImage(`data:image/png;base64,${responseData.mask_base64}`)
        console.log('✅ Mask image set!')
      } else {
        console.warn('⚠️ No segmented image in response')
      }

      // Set metrics
      if (responseData.predictions) {
        setMetrics({
          diseasePixels: responseData.predictions.disease_pixels,
          totalPixels: responseData.predictions.total_pixels,
          diseasePercentage: responseData.predictions.disease_percentage
        })
        console.log('✅ Metrics set:', responseData.predictions)
      }
    } catch (err) {
      console.error('❌ Error during segmentation:', err)
      const errorMessage = err instanceof Error ? err.message : 'An error occurred during segmentation'
      setError(errorMessage)

      // Check if it's a network error
      if (err instanceof TypeError && err.message.includes('fetch')) {
        setError('Cannot connect to backend server. Please make sure the backend is running on http://localhost:5000')
      }
    } finally {
      setLoading(false)
      console.log('🏁 Segmentation process completed')
    }
  }

  const handleReset = () => {
    setSelectedImage(null)
    setSelectedFile(null)
    setSegmentedImage(null)
    setError(null)
    setMetrics(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-content">
          <h1 className="title">
            <span className="title-icon">🌾</span>
            Rice Leaf Disease Segmentation
          </h1>
          <p className="subtitle">AI-powered semantic segmentation using SegFormer Model</p>
          <button className="info-button" onClick={() => setShowInfoModal(true)} title="About">
            ℹ️ Info
          </button>
        </div>
      </header>

      {/* Info Modal */}
      {showInfoModal && (
        <div className="modal-overlay" onClick={() => setShowInfoModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>About This Application</h2>
              <button className="modal-close" onClick={() => setShowInfoModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="info-section">
                <h3>🌾 Rice Leaf Disease Segmentation</h3>
                <p>
                  This application uses advanced AI technology to detect and segment disease areas
                  on rice leaf images. It helps farmers and agricultural experts identify plant diseases
                  quickly and accurately.
                </p>
              </div>

              <div className="info-section">
                <h3>🤖 Technology</h3>
                <ul>
                  <li><strong>Model:</strong> SegFormer - State-of-the-art semantic segmentation</li>
                  <li><strong>Framework:</strong> PyTorch for deep learning</li>
                  <li><strong>Frontend:</strong> React + TypeScript + Vite</li>
                  <li><strong>Backend:</strong> Flask REST API</li>
                </ul>
              </div>

              <div className="info-section">
                <h3>🔬 Model Variants Comparison</h3>
                <p>SegFormer offers different model variants with varying complexity and performance:</p>
                <div className="variant-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Variant</th>
                        <th>Parameters</th>
                        <th>Speed</th>
                        <th>Accuracy</th>
                        <th>Use Case</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><strong>B0</strong></td>
                        <td>3.8M</td>
                        <td>⚡⚡⚡⚡⚡</td>
                        <td>⭐⭐⭐</td>
                        <td>Fast inference, limited resources</td>
                      </tr>
                      <tr>
                        <td><strong>B1</strong></td>
                        <td>13.7M</td>
                        <td>⚡⚡⚡⚡</td>
                        <td>⭐⭐⭐⭐</td>
                        <td>Balanced performance</td>
                      </tr>
                      <tr>
                        <td><strong>B2</strong></td>
                        <td>27.4M</td>
                        <td>⚡⚡⚡</td>
                        <td>⭐⭐⭐⭐</td>
                        <td>Good accuracy with moderate speed</td>
                      </tr>
                      <tr>
                        <td><strong>B3</strong></td>
                        <td>47.3M</td>
                        <td>⚡⚡</td>
                        <td>⭐⭐⭐⭐⭐</td>
                        <td>High accuracy applications</td>
                      </tr>
                      <tr>
                        <td><strong>B4</strong></td>
                        <td>64.1M</td>
                        <td>⚡</td>
                        <td>⭐⭐⭐⭐⭐</td>
                        <td>Production-level accuracy</td>
                      </tr>
                      <tr className="highlight-row">
                        <td><strong>B5</strong></td>
                        <td>84.7M</td>
                        <td>⚡</td>
                        <td>⭐⭐⭐⭐⭐</td>
                        <td>Best accuracy (Recommended)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="variant-note">
                  <strong>Note:</strong> B5 is recommended for this application as it provides the best
                  segmentation accuracy for detecting disease areas on rice leaves.
                </p>
              </div>

              <div className="info-section">
                <h3>📋 How to Use</h3>
                <ol>
                  <li>Click "Choose Image" to upload a rice leaf image</li>
                  <li>Click "Analyze Image" to process the image</li>
                  <li>View the segmentation results with disease areas highlighted in red</li>
                  <li>Check the metrics to see disease coverage percentage</li>
                </ol>
              </div>

              <div className="info-section">
                <h3>📊 Output Information</h3>
                <ul>
                  <li><strong>Disease Pixels:</strong> Number of pixels detected as diseased</li>
                  <li><strong>Total Pixels:</strong> Total number of pixels in the image</li>
                  <li><strong>Disease Coverage:</strong> Percentage of diseased area</li>
                </ul>
              </div>

              <div className="info-section">
                <h3>💡 Features</h3>
                <ul>
                  <li>Real-time semantic segmentation</li>
                  <li>Visual overlay with disease highlighting</li>
                  <li>Detailed metrics and statistics</li>
                  <li>User-friendly interface</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="main">
        <div className="container">
          {/* Upload Section */}
          {!selectedImage ? (
            <div className="upload-section">
              <div className="upload-card">
                <div className="upload-icon">📤</div>
                <h2 className="upload-title">Upload Rice Leaf Image</h2>
                <p className="upload-description">
                  Select an image to detect and segment disease areas
                </p>

                {/* Model Variant Selector */}
                <div className="variant-selector">
                  <label htmlFor="variant" className="variant-label">
                    🤖 Model Variant:
                  </label>
                  <select
                    id="variant"
                    value={modelVariant}
                    onChange={(e) => setModelVariant(e.target.value)}
                    className="variant-select"
                  >
                    <option value="B0">SegFormer B0 (Fastest)</option>
                    <option value="B1">SegFormer B1</option>
                    <option value="B2">SegFormer B2</option>
                    <option value="B3">SegFormer B3</option>
                    <option value="B4">SegFormer B4</option>
                    <option value="B5">SegFormer B5 (Best Accuracy)</option>
                  </select>
                </div>

                <label className="upload-button">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="file-input"
                  />
                  Choose Image
                </label>
                <p className="upload-hint">Supports JPG, PNG • Max 10MB</p>
              </div>
            </div>
          ) : (
            <div className="result-section">
              {/* Image Comparison */}
              <div className="image-grid">
                <div className="image-card">
                  <div className="image-header">
                    <h3>Original Image</h3>
                  </div>
                  <div className="image-wrapper">
                    <img src={selectedImage} alt="Original" className="preview-image" />
                  </div>
                </div>

                {segmentedImage && (
                  <div className="image-card">
                    <div className="image-header">
                      <h3>Segmented Result</h3>
                    </div>
                    <div className="image-wrapper">
                      <img src={segmentedImage} alt="Segmented" className="preview-image" />
                      <div className="disease-indicator">
                        <span className="indicator-dot"></span>
                        Disease areas highlighted
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Metrics */}
              {metrics && (
                <div className="metrics-card">
                  <h3 className="metrics-title">Segmentation Results</h3>
                  <div className="metrics-grid">
                    <div className="metric-item">
                      <div className="metric-label">Disease Pixels</div>
                      <div className="metric-value">{metrics.diseasePixels.toLocaleString()}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Total Pixels</div>
                      <div className="metric-value">{metrics.totalPixels.toLocaleString()}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Disease Coverage</div>
                      <div className="metric-value">{metrics.diseasePercentage.toFixed(2)}%</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Error Display */}
              {error && (
                <div className="error-message">
                  <span className="error-icon">⚠️</span>
                  {error}
                </div>
              )}

              {/* Action Buttons */}
              <div className="action-buttons">
                <button
                  onClick={handleSegment}
                  disabled={loading}
                  className="button button-primary"
                >
                  {loading ? (
                    <>
                      <span className="spinner"></span>
                      Processing...
                    </>
                  ) : (
                    <>🔍 Analyze Image</>
                  )}
                </button>
                <button onClick={handleReset} className="button button-secondary">
                  🔄 Upload New Image
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="footer">
        <p>
          Created with 💚 by{' '}
          <a
            href="https://github.com/meinhere"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
            style={{ textDecoration: 'none' }}
            onMouseEnter={(e) => e.currentTarget.style.textDecoration = 'underline'}
            onMouseLeave={(e) => e.currentTarget.style.textDecoration = 'none'}
          >
            meinhere
          </a>
          {' '}© 2025 • All rights reserved
        </p>
      </footer>
    </div>
  )
}

export default App
