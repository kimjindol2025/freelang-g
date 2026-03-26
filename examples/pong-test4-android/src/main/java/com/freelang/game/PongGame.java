package com.freelang.game;

import com.badlogic.gdx.ApplicationAdapter;
import com.badlogic.gdx.Gdx;
import com.badlogic.gdx.Input;
import com.badlogic.gdx.graphics.GL20;
import com.badlogic.gdx.graphics.g2d.SpriteBatch;
import com.badlogic.gdx.graphics.glutils.ShapeRenderer;
import com.badlogic.gdx.graphics.Color;

public class PongGame extends ApplicationAdapter {
  private SpriteBatch batch;
  private ShapeRenderer shapeRenderer;

  // Global variables
  private float ball_x = 400f;
  private float ball_y = 300f;
  private float ball_vx = 5f;
  private float ball_vy = 4f;
  private float ball_size = 8f;

  @Override
  public void create() {
    batch = new SpriteBatch();
    shapeRenderer = new ShapeRenderer();
    shapeRenderer.setAutoShapeType(true);
  }

  @Override
  public void render() {
    Gdx.gl.glClearColor(0, 0, 0, 1);
    Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT);

    float deltaTime = Gdx.graphics.getDeltaTime();

    fl_update(deltaTime);

    // Input handling

    // Rendering
    batch.begin();
    fl_draw();
    batch.end();

    shapeRenderer.begin(ShapeRenderer.ShapeType.Filled);
    shapeRenderer.end();
  }

  @Override
  public void dispose() {
    batch.dispose();
    shapeRenderer.dispose();
  }

  private void fl_update(float dt) {
    ball_x = ball_x + ball_vx;
    ball_y = ball_y + ball_vy;
  }

  private void fl_draw() {
    clearBackground(0x000000ff);
    drawCircle(ball_x, ball_y, ball_size, 0xffffffff);
  }

  // Helper methods
  private void clearBackground(int color) {
    Gdx.gl.glClearColor(((color >> 16) & 0xFF) / 255f, ((color >> 8) & 0xFF) / 255f, (color & 0xFF) / 255f, 1f);
  }

  private void drawRect(float x, float y, float w, float h, int color) {
    shapeRenderer.setColor(new Color(color));
    shapeRenderer.rect(x, y, w, h);
  }

  private void drawCircle(float x, float y, float radius, int color) {
    shapeRenderer.setColor(new Color(color));
    shapeRenderer.circle(x, y, radius);
  }

  private void drawText(String text, float x, float y, float size, int color) {
    // Text rendering requires BitmapFont (simplified)
  }

  private void drawLine(float x1, float y1, float x2, float y2, int color) {
    shapeRenderer.setColor(new Color(color));
    shapeRenderer.line(x1, y1, x2, y2);
  }

  private boolean isKeyDown(String key) {
    int gdxKey = Input.Keys.W; // TODO: map key
    return Gdx.input.isKeyPressed(gdxKey);
  }

  private float getDeltaTime() {
    return Gdx.graphics.getDeltaTime();
  }

  private int getScreenWidth() {
    return Gdx.graphics.getWidth();
  }

  private int getScreenHeight() {
    return Gdx.graphics.getHeight();
  }

  private int getMouseX() {
    return Gdx.input.getX();
  }

  private int getMouseY() {
    return Gdx.graphics.getHeight() - Gdx.input.getY();
  }

  private void closeWindow() {
    Gdx.app.exit();
  }
}