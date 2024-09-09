package com.GoldMiner.util;

import javax.swing.*;
import java.awt.*;

/**
 * 图像类
 */
public class Img {
    // 背景图片
    public static ImageIcon bg = new ImageIcon("src/com/GoldMiner/image/bkg.png");
    public static ImageIcon man = new ImageIcon("src/com/GoldMiner/image/man.png");
    public static Image hook = new ImageIcon("src/com/GoldMiner/image/claw.png").getImage();
    public static Image logo = new ImageIcon("src/com/GoldMiner/image/logo.png").getImage();
    public static  ImageIcon loginbg = new ImageIcon("src/com/GoldMiner/image/login.jpg");
    public static ImageIcon gold2 = new ImageIcon("src/com/GoldMiner/image/gold2.gif");
    public static ImageIcon gold1 = new ImageIcon("src/com/GoldMiner/image/gold1.gif");
    public static ImageIcon gold3 = new ImageIcon("src/com/GoldMiner/image/gold3.gif");
    public static  ImageIcon stone = new ImageIcon("src/com/GoldMiner/image/stone.png");
    public Img(){
        JLabel BACKGROUD1 = new JLabel(new ImageIcon("image/bg1.png"));
    }
}
